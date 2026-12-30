import "server-only"
import { beginOf, deadlineIn, normalizeOptions, progressOf, randomSeed, setupOf, waitingPlayers, type OptionValues } from "@pbgo/engine-kit"
import type { GameEntry, PlayableGame } from "../lib/binding"
import { type PublicGame, type PublicPlayer, type GameStatus, UPDATE_EVENT, gameChannel } from "../lib/game-types"
import { DEFAULT_LOCALE, type Locale } from "../lib/i18n"
import { lengthOf, type TableSettings } from "../lib/table-settings"
import { publicTakeBack, type TakeBackRecord } from "../lib/take-back"
import { sanityClient } from "../sanity/client"
import { trackAnonymously } from "./analytics"
import { ApiError } from "./api"
import { validCode, generateCode, normalizeCode } from "./code"
import { isMissingColumn } from "./db-error"
import { type LoggedStep, type LogWrite, readLog, viewLogged, writeLog } from "./game-log"
import { expirePatch, readyExpired, readyIds, readyLeft } from "./ready"
import { supabaseAdmin } from "./supabase"
import { isSeated, seatedPlayers } from "./table-rules"
import { readTakeBack } from "./take-back"
import { publicTakeover } from "./takeover"

/** A table, as stored in `games` (one table per game and code: `(game, code)` is the key). */
export type GameRow = {
  code: string
  host_id: string
  status: GameStatus
  /** The people at the table, in the order they sat down: the engine's `PlayerInfo`, plus the picture of their account when they have one */
  players: PublicPlayer[]
  options: OptionValues
  /** Engine state (the game's own type), null in the lobby */
  state: unknown
  replay: string[]
  /** Votes to play for the players the game waits for: `<state fingerprint>:<voter>:<target>` (see `takeover.ts`) */
  takeover_votes: string[]
  /** Last time the server saw each player (player id → ISO time), written by `markSeen` (`presence.ts`) without a new version */
  seen?: Record<string, string>
  /** The ready check of a table that is `starting` (`ready.ts`): when each player said they were ready (player id → ISO time), empty otherwise */
  ready_at?: Record<string, string>
  /** When the ready check ends (ISO), null outside `starting` */
  ready_deadline?: string | null
  /**
   * What the host set apart from the engine's options (`games.settings`, migration 0014): who may join, how fast it is played, how many seats. Not read with the table (`COLUMNS` does not have it, so that a project where the migration is not
   * applied yet is not broken): `readTableSettingsOf` reads it, and the route that sets it writes it through `updateGame`.
   */
  settings?: TableSettings
  /** When a game that is `paused` stopped and the seat that paused it, null when the server did (migration 0043). Not read with the table, like the settings: `readPause` reads them */
  paused_at?: string | null
  paused_by?: string | null
  version: number
  updated_at?: string
  created_at?: string
}

type GameRef = Pick<GameEntry, "slug">

const COLUMNS = "code, host_id, status, players, options, state, replay, takeover_votes, seen, ready_at, ready_deadline, version, updated_at, created_at"

// Concurrent writes (e.g. every player confirming the opening at once): retry after a growing random pause
const MAX_ATTEMPTS = 8
const pause = (attempt: number) => new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 60 * (attempt + 1)))

export async function readGame(game: GameRef, rawCode: string): Promise<GameRow> {
  const code = normalizeCode(rawCode)
  if (!validCode(code)) throw new ApiError("INVALID_CODE")
  const { data, error } = await supabaseAdmin().from("games").select(COLUMNS).eq("game", game.slug).eq("code", code).maybeSingle()
  if (error) throw error
  if (!data) throw new ApiError("GAME_NOT_FOUND", 404)
  return data as GameRow
}

/** When the game of a table that is `paused` stopped, and who paused it. Never throws: null when it cannot be read, a failure being logged. */
export async function readPause(slug: string, code: string): Promise<{ paused_at: string; paused_by: string | null } | null> {
  const { data, error } = await supabaseAdmin().from("games").select("paused_at, paused_by").eq("game", slug).eq("code", code).maybeSingle()
  if (error) console.error("The pause of a table could not be read", { game: slug }, error.code, error.message)
  const pause = data as { paused_at: string | null; paused_by: string | null } | null
  return pause?.paused_at ? { paused_at: pause.paused_at, paused_by: pause.paused_by } : null
}

/** A table nobody has written to for this long is no longer the one a player "sits at": a lobby walked away from, a game dropped. Presence does not count (`touch_game_player` leaves `updated_at` alone), a move or a join does. */
export const TABLE_IDLE_MS = 6 * 60 * 60 * 1000

/** How many of a player's most recent tables `findPlayerGame` looks at for one they did not leave: a player is seldom at more than a few. */
const RECENT_TABLES = 10

/**
 * The table a player sits at in a game: the one that waits for players, is starting or is being played and that was written last, null when there is none. The platform's page of the game asks it
 * to show a visitor their lobby or their game (PLT-106). A table idle for `TABLE_IDLE_MS` is left out, so that a player is never held by a table they have forgotten, and so is a game they left (PLT-120: their seat stays at
 * the table, marked `left`, and the table is not theirs any more). The people of a table are a column of `games` (jsonb), not rows of their own: this reads the game's recent tables with a containment filter, which asks
 * for no index while there are few, and looks at the first few for one they did not leave; PLT-13's `table_players` replaces it.
 */
export async function findPlayerGame(game: GameRef, playerId: string, now = Date.now()): Promise<GameRow | null> {
  const { data, error } = await supabaseAdmin()
    .from("games")
    .select(COLUMNS)
    .eq("game", game.slug)
    .in("status", ["lobby", "starting", "playing"])
    .gte("updated_at", new Date(now - TABLE_IDLE_MS).toISOString())
    // The JSON as a string: for an array supabase-js writes a Postgres array literal (`{…}`), which a jsonb column does not read
    .contains("players", JSON.stringify([{ id: playerId }]))
    .order("updated_at", { ascending: false })
    .limit(RECENT_TABLES)
  if (error) throw error
  return ((data ?? []) as GameRow[]).find((row) => isSeated(row, playerId)) ?? null
}

/**
 * Opens a table. `ranked` opens it to count for the ratings (`games.ranked`, migration 0006): the games it plays are written down as ranked when every seat is a different account, and counted for the ratings of those who played
 * their own moves. A ranked search opens them (`server/quick-play.ts`). The column is only written for a ranked table, so that a normal one is created as it always was, and a project where the migration is not applied yet keeps opening tables.
 * `settings` are the host's choices at the top of the lobby (`TableSettings`, migration 0014: who may join, the speed, the seats), written with the table so that it is public from the first moment it is listed. They are kept to what was set, and a project
 * where the migration is not applied yet opens the table without them (a private table, as every table was) instead of refusing to open one.
 */
export async function createGame(
  game: PlayableGame,
  host: PublicPlayer,
  options: OptionValues = normalizeOptions(game.binding.GAME.options, {}),
  { ranked = false, settings }: { ranked?: boolean; settings?: TableSettings } = {},
): Promise<GameRow> {
  const db = supabaseAdmin()
  let withSettings = settings !== undefined && Object.keys(settings).length > 0
  for (let attempt = 0; attempt < 5; attempt++) {
    const row: GameRow = {
      code: generateCode(),
      host_id: host.id,
      status: "lobby",
      players: [host],
      options,
      state: null,
      replay: [],
      takeover_votes: [],
      // The host is at the table just now: a public table is listed while somebody who sits at it was seen lately, and it should be from its first moment, not once the page has asked for it again
      seen: { [host.id]: new Date().toISOString() },
      ready_at: {},
      ready_deadline: null,
      version: 0,
    }
    const { error } = await db.from("games").insert({ game: game.slug, ...row, ...(ranked ? { ranked: true } : {}), ...(withSettings ? { settings } : {}) })
    if (!error) return withSettings ? { ...row, settings } : row
    if (withSettings && isMissingColumn(error)) {
      console.error("The settings of a table could not be kept: migration 0014 is not applied", { game: game.slug })
      withSettings = false
      continue
    }
    if (error.code !== "23505") throw error
  }
  throw new ApiError("CODE_UNAVAILABLE", 500)
}

/**
 * Fingerprint of a state, the stamp of the takeover votes (`takeover_votes` column, see `takeover.ts`).
 * Every move changes the state, so its fingerprint: stale votes are ignored without having to purge them.
 */
export function stateFingerprint(state: unknown): string {
  const text = JSON.stringify(state ?? null)
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

/**
 * What a modifier of `updateGame` changes: columns of the table, and what the move adds to its log (`log`, which is not a column: the log has a table of its own, `game_log`). A game that says nothing of what its moves did leaves `log` out.
 */
export type GamePatch = Partial<Omit<GameRow, "code" | "version">> & { log?: LogWrite }

export async function updateGame(
  game: GameRef,
  code: string,
  modifier: (row: GameRow) => GamePatch | null,
  { quiet = false }: { quiet?: boolean } = {},
): Promise<GameRow> {
  const db = supabaseAdmin()
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    if (attempt > 0) await pause(attempt)
    const row = await readGame(game, code)
    const patch = modifier(row)
    if (!patch) return row
    const { log, ...columns } = patch
    // The votes to start a game again are the ones of a game in play (`lib/restart.ts`): a table that ends or is paused forgets them, or they would count for its rematch
    if (columns.status && columns.status !== row.status && !columns.replay && row.replay.length > 0) columns.replay = []
    // `quiet` (votes): the version changes so clients refresh, but not the turn's inactivity clock
    const updatedAt = quiet && !("state" in columns) && row.updated_at ? row.updated_at : new Date().toISOString()
    const next = { ...row, ...columns, version: row.version + 1, updated_at: updatedAt }
    const { data, error } = await db
      .from("games")
      .update({ ...columns, version: next.version, updated_at: updatedAt })
      .eq("game", game.slug)
      .eq("code", row.code)
      .eq("version", row.version)
      .select("code")
    if (error) throw error
    if (data.length === 1) {
      // What the move said is written before the others are told, so that whoever reads the table on the ping finds it in the log
      if (log) await writeLog(game.slug, row.code, next.version, log)
      await notify(game.slug, row.code, next.version)
      return next
    }
  }
  throw new ApiError("CONFLICT", 409)
}

async function notify(slug: string, code: string, version: number) {
  try {
    await supabaseAdmin().channel(gameChannel(slug, code)).httpSend(UPDATE_EVENT, { version })
  } catch (error) {
    console.error("Realtime broadcast failed", error)
  }
}

/**
 * A table whose ready check has run out of time goes back to the lobby without those who were not ready (`expirePatch`). Nothing runs on a timer, so the first request that looks at such a table ends the check: the read
 * route that every board polls, the board's page, the ready route and the start route all pass the row they read through here. The row of any other table comes back as it is, with no write; the realtime ping of the write tells the others.
 */
export async function settleReadyCheck(game: GameRef, row: GameRow, now = Date.now()): Promise<GameRow> {
  if (!readyExpired(row, now)) return row
  const settled = await updateGame(game, row.code, (current) => (readyExpired(current, now) ? expirePatch(current) : null))
  // A check that ended with nobody ready left a lobby that holds no one: it goes (PLT-21)
  if (await deleteEmptyTable(game, settled)) trackAnonymously("table_deleted", { game: game.slug, reason: "nobody_ready" })
  return settled
}

/**
 * Deletes a table that nobody sits at any more (the owner's rule, PLT-21): the last player who leaves a lobby, a ready check or a game in progress, and a ready check that ends with nobody ready, leave a row that holds no one and that
 * nobody can come back to (a player who left does not return), so it goes at once instead of waiting for the nightly clean-up. `row` is the table as the write that emptied it left it, and the delete is guarded by its `version`: a player who
 * sat down since keeps the table. A table that is over is never deleted here, since its game is written down after the response from its row (`recordGameResult`), and the nightly job takes it. Never throws, a failure being
 * logged and the nightly job taking the table in the end. Says whether it was deleted.
 */
export async function deleteEmptyTable(game: GameRef, row: Pick<GameRow, "code" | "status" | "players" | "version">): Promise<boolean> {
  if (row.status === "over" || seatedPlayers(row.players).length > 0) return false
  try {
    const { data, error } = await supabaseAdmin().from("games").delete().eq("game", game.slug).eq("code", row.code).eq("version", row.version).select("code")
    if (error) {
      console.error("An empty table could not be deleted", { game: game.slug }, error.code, error.message)
      return false
    }
    return (data ?? []).length === 1
  } catch (error) {
    console.error("An empty table could not be deleted", { game: game.slug }, error instanceof Error ? error.message : error)
    return false
  }
}

/** Data loaded on the server before `GAME.setup` (e.g. Courtisans' missions from Sanity): the game's optional `loadSetupData`. */
export async function loadSetupData(game: PlayableGame, options: OptionValues = {}, locale: Locale = DEFAULT_LOCALE): Promise<unknown> {
  return game.binding.loadSetupData?.({ game, locale, sanity: sanityClient(game), options })
}

/** Data given to the board (`data` prop of its `Game`, e.g. Courtisans' card catalog): the game's optional `loadGameData`. */
export async function loadGameData(game: PlayableGame, locale: Locale = DEFAULT_LOCALE): Promise<unknown> {
  return game.binding.loadGameData?.({ game, locale, sanity: sanityClient(game) })
}

/**
 * A new game for the players of `row`. `settings` are the table's (`readTableSettingsOf`, read before the write): its speed says how long the game is (`lengthOf`), for a game that has several lengths.
 */
export function newGame(game: PlayableGame, row: GameRow, settings: Pick<TableSettings, "pace">, data?: unknown, now = Date.now()): Pick<GameRow, "status" | "state" | "replay" | "takeover_votes"> & { log?: LogWrite } {
  const { GAME } = game.binding
  const options = normalizeOptions(GAME.options, row.options, { playerCount: row.players.length })
  // The engine is given `PlayerInfo` and nothing more: a picture of an account is for the seat labels, never for the state
  const players = row.players.map(({ id, nickname }) => ({ id, nickname }))
  // A secret seed: the whole game comes from it, so the state alone holds it and it never leaves the server
  const goal = GAME.goalFor?.(lengthOf(settings), players.length)
  const opened = setupOf(GAME, { players, options, seed: randomSeed(), data, ...(goal === undefined ? {} : { goal }) })
  // A new game on the table starts a new log, when the game keeps one, and the log opens with what the setup said (the first round dealt). A game that says nothing never touches `game_log`
  // The clock of the first step starts when the game is live: here for a table that is played at once, and again when the last player of a ready check is ready
  return { status: "playing", state: beginOf(GAME, opened.state, now), replay: [], takeover_votes: [], ...(GAME.step ? { log: { reset: true, entries: opened.events } } : {}) }
}

/**
 * The table as `playerId` sees it. `waitingFor`, `present` and `takeovers` are public information, identical for every viewer
 * except that the viewer counts as present (their request is being served right now; `markSeen` records it after the response).
 */
export function publicGame(game: PlayableGame, row: GameRow, playerId: string | null, now = Date.now(), steps: readonly LoggedStep[] = [], lastMove: TakeBackRecord | null = null): PublicGame {
  const { GAME } = game.binding
  // A player who left the game is no longer a member of the table: they see it as anybody does, and they are not present for the takeover (PLT-120)
  const member = isSeated(row, playerId)
  const playing = row.status === "playing" && !!row.state
  const waitingFor = playing ? waitingPlayers(GAME, row.state) : []
  const { present, takeovers } = publicTakeover({
    players: seatedPlayers(row.players),
    seen: row.seen,
    viewer: playerId,
    waiting: waitingFor,
    entries: playing ? row.takeover_votes : [],
    fingerprint: playing ? stateFingerprint(row.state) : "",
    now,
  })
  return {
    code: row.code,
    hostId: row.host_id,
    status: row.status,
    players: row.players,
    meId: member ? playerId : null,
    options: row.options ?? normalizeOptions(GAME.options, {}),
    replay: row.replay,
    ready: row.status === "starting" ? readyIds(row) : [],
    readyInMs: readyLeft(row, now),
    deadlineInMs: playing ? deadlineIn(GAME, row.state, now) : null,
    waitingFor,
    present,
    takeovers,
    takeBack: playing ? publicTakeBack(lastMove, row.version, member ? playerId : null, now) : null,
    ...(row.status === "paused" && row.paused_at ? { pause: { at: row.paused_at, by: row.paused_by ?? null } } : {}),
    version: row.version,
    progress: row.state ? progressOf(GAME, row.state) : null,
    updatedAt: row.updated_at ?? null,
    createdAt: row.created_at ?? null,
    view: row.state ? GAME.view(row.state, member ? playerId : null) : null,
    log: viewLogged(steps, member ? playerId : null),
  }
}

/**
 * The table as `playerId` sees it, with its log and the move that can be taken back: `publicGame` after a read of the log of the table, and, just after a move in a game that lets one be taken back, of that move (`readTakeBack`). Every route that answers a player with the table goes through it. A game that says nothing of what its moves did, and a table with no
 * game in it yet, have no log and cost no read.
 */
export async function servedGame(game: PlayableGame, row: GameRow, playerId: string | null, now = Date.now()): Promise<PublicGame> {
  const { GAME } = game.binding
  const [steps, lastMove, pause] = await Promise.all([
    GAME.step && row.state ? readLog(game.slug, row.code) : [],
    GAME.takeBack ? readTakeBack(game.slug, row, now) : null,
    row.status === "paused" && !row.paused_at ? readPause(game.slug, row.code) : null,
  ])
  return publicGame(game, pause ? { ...row, ...pause } : row, playerId, now, steps, lastMove)
}
