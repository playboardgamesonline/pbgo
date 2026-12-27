import "server-only"
import type { OptionValues } from "@pbgo/engine-kit"
import type { GameEntry } from "../lib/binding"
import type { GameStatus, PublicPlayer } from "../lib/game-types"
import { parseTableSettings, type TableSettings } from "../lib/table-settings"
import { isMissingColumn, isMissingFunction } from "./db-error"
import type { OpenGame } from "../lib/open-games"
import { TABLE_IDLE_MS } from "./games"
import { DESERTED_MS, lastLife } from "./pause"
import { getPlayerId } from "./player"
import { supabaseAdmin } from "./supabase"
import { isSeated, seatedPlayers } from "./table-rules"
import { presentPlayers } from "./takeover"

/**
 * What the platform knows of the tables a member sits at, across the games (PLT-120). A table is a row of `games` and its seats are the player ids of each game's cookie; the account that holds a seat is recorded apart (`games.member_ids`,
 * migration 0005), so the question "which tables is this account at" and the question "is this seat in a game somewhere else" are answered by the database (`member_tables` and `busy_seats`, migration 0013), not by the browser.
 * A table counts while it is a lobby, starting or being played and was written in the last `TABLE_IDLE_MS`; a seat that left does not count (`server/table-rules.ts`).
 */

/** A table of a member: not over, with the people who sit at it as the table shows them. */
export type MemberTable = {
  /** The slug of the game */
  game: string
  code: string
  status: Exclude<GameStatus, "over">
  hostId: string
  players: PublicPlayer[]
  options: OptionValues
  /** The seat the member holds at it: one of the `players`, who they are among the people at the table */
  seat: string
  createdAt: string
  updatedAt: string
}

type MemberTableRow = {
  game: string
  code: string
  status: MemberTable["status"]
  host_id: string
  players: PublicPlayer[] | null
  options: OptionValues | null
  seat: string
  created_at: string
  updated_at: string
}

/** The idle time as the database reads it (an interval). It is given every time, so that the one in `TABLE_IDLE_MS` is the only one. */
const IDLE = `${Math.round(TABLE_IDLE_MS / 1000)} seconds`

/**
 * The tables the member sits at, the one written last first. Throws what the database says (a project where migration 0013 is not applied yet has no such function): the page that asks decides what to do without them.
 */
export async function readMemberTables(userId: string): Promise<MemberTable[]> {
  const { data, error } = await supabaseAdmin().rpc("member_tables", { p_user: userId, p_idle: IDLE })
  if (error) throw error
  return ((data ?? []) as MemberTableRow[]).map((row) => ({
    game: row.game,
    code: row.code,
    status: row.status,
    hostId: row.host_id,
    players: row.players ?? [],
    options: row.options ?? {},
    seat: row.seat,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }))
}

/**
 * The tables a player sits at in one game, the one written last first: the lobbies, the ready check and the game in progress, as `readMemberTables` has them. A guest is known by the cookie of the game alone, so this is all of their tables there are to know; a
 * member's seat at a game is the same cookie. Like `findPlayerGame` it reads the game's recent tables with a containment filter, and leaves out a table idle for `TABLE_IDLE_MS` and a game the player left. Throws what the database says.
 */
export async function readPlayerTables(game: string, playerId: string, now = Date.now()): Promise<MemberTable[]> {
  const { data, error } = await supabaseAdmin()
    .from("games")
    .select("code, status, host_id, players, options, created_at, updated_at")
    .eq("game", game)
    .in("status", ["lobby", "starting", "playing"])
    .gte("updated_at", new Date(now - TABLE_IDLE_MS).toISOString())
    // The JSON as a string: for an array supabase-js writes a Postgres array literal (`{…}`), which a jsonb column does not read
    .contains("players", JSON.stringify([{ id: playerId }]))
    .order("updated_at", { ascending: false })
    .limit(20)
  if (error) throw error
  return ((data ?? []) as Array<Omit<MemberTableRow, "game" | "seat">>)
    .filter((row) => (row.players ?? []).some((player) => player.id === playerId && player.left !== true))
    .map((row) => ({
      game,
      code: row.code,
      status: row.status,
      hostId: row.host_id,
      players: row.players ?? [],
      options: row.options ?? {},
      seat: playerId,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))
}

type OpenGameRow = {
  game: string
  code: string
  status: "playing" | "paused"
  players: PublicPlayer[]
  seen: Record<string, string> | null
  ranked: boolean | null
  paused_at: string | null
  updated_at: string
}

/** A game that waits for the player at `seat`, as they are told of it. One that nobody is at any more is paused, whether or not a request has looked at its table since (`settleDeserted`). `here`: this browser holds the seat. */
function openGameOf(row: OpenGameRow, seat: string, here: boolean, now: number): OpenGame {
  const present = presentPlayers(row.players, row.seen, now)
  const stopped = row.paused_at ? Date.parse(row.paused_at) : lastLife(row)
  const paused = row.status === "paused" || (row.ranked !== true && now - stopped >= DESERTED_MS)
  return {
    game: row.game,
    code: row.code,
    status: paused ? "paused" : "playing",
    ranked: row.ranked === true,
    players: seatedPlayers(row.players)
      .filter((player) => player.id !== seat)
      .map((player) => ({ nickname: player.nickname, avatarUrl: player.avatarUrl ?? null, present: present.includes(player.id) })),
    at: new Date(stopped).toISOString(),
    here,
  }
}

/**
 * The games a member has not finished, in play or paused, the last one played first (`member_open_games`, migration 0043): they are told of them when they come back, and their career lists them. A seat is the secret of a browser's cookie, so each says
 * whether this browser holds it: the game can only be taken up again where it was played. Never throws: none where the migration is not applied yet, or when the database cannot answer (a failure is logged).
 */
export async function readOpenGames(userId: string, now = Date.now()): Promise<OpenGame[]> {
  try {
    const { data, error } = await supabaseAdmin().rpc("member_open_games", { p_user: userId })
    if (error) {
      if (!isMissingFunction(error)) console.error("The open games of a member could not be read", error.code, error.message)
      return []
    }
    const rows = (data ?? []) as Array<OpenGameRow & { seat: string }>
    return await Promise.all(rows.map(async (row) => openGameOf(row, row.seat, (await getPlayerId(row.game)) === row.seat, now)))
  } catch (error) {
    console.error("The open games of a member could not be read", error instanceof Error ? error.message : error)
    return []
  }
}

/** The same for a guest, who is known by the cookie of one game alone: the games of `slug` that this browser has not finished. Never throws, like `readOpenGames`. */
export async function readGuestOpenGames(slug: string, now = Date.now()): Promise<OpenGame[]> {
  try {
    const seat = await getPlayerId(slug)
    if (!seat) return []
    const { data, error } = await supabaseAdmin()
      .from("games")
      .select("game, code, status, players, seen, ranked, paused_at, updated_at")
      .eq("game", slug)
      .in("status", ["playing", "paused"])
      // The JSON as a string, as in `findPlayerGame`
      .contains("players", JSON.stringify([{ id: seat }]))
      .order("updated_at", { ascending: false })
      .limit(10)
    if (error) {
      if (!isMissingColumn(error)) console.error("The open games of a guest could not be read", { game: slug }, error.code, error.message)
      return []
    }
    return ((data ?? []) as OpenGameRow[]).filter((row) => isSeated(row, seat)).map((row) => openGameOf(row, seat, true, now))
  } catch (error) {
    console.error("The open games of a guest could not be read", { game: slug }, error instanceof Error ? error.message : error)
    return []
  }
}

/** A table of a member that has begun: in its ready check, or being played. */
export type ActiveTable = MemberTable & { status: "starting" | "playing" }

/** The table a member is taken to: the one that is in its ready check or being played, the one written last when there are several (there should be one: a table does not start while a player is in a game). Null when there is none. */
export const activeTable = (tables: readonly MemberTable[]): ActiveTable | null => tables.find((table): table is ActiveTable => table.status === "starting" || table.status === "playing") ?? null

/** Whether the member has a table that may begin any moment: a lobby, or a table in its ready check. Their browser then asks sooner where it should be (`BEAT_SOON_MS`). */
export const hasTableToWatch = (tables: readonly MemberTable[]): boolean => tables.some((table) => table.status === "lobby" || table.status === "starting")

/**
 * The seats of a table that are in a game somewhere else, whose table therefore does not start (`PLAYER_BUSY`). Never throws: a rule that cannot be checked lets the table start, and a project where migration 0013 is not applied
 * yet keeps starting tables, as the recorder and the presence do. A failure is logged.
 */
export async function busySeats(game: Pick<GameEntry, "slug">, code: string): Promise<string[]> {
  try {
    const { data, error } = await supabaseAdmin().rpc("busy_seats", { p_game: game.slug, p_code: code, p_idle: IDLE })
    if (error) {
      console.error("The busy seats of a table could not be read", { game: game.slug }, error.code, error.message)
      return []
    }
    return Array.isArray(data) ? data.filter((seat): seat is string => typeof seat === "string") : []
  } catch (error) {
    console.error("The busy seats of a table could not be read", { game: game.slug }, error instanceof Error ? error.message : error)
    return []
  }
}

/** A public lobby: a table that waits for players and that its host listed (PLT-21, phase B), with the people who sit at it and what the host set. */
export type PublicTable = {
  /** The slug of the game */
  game: string
  code: string
  hostId: string
  players: PublicPlayer[]
  options: OptionValues
  settings: TableSettings
  createdAt: string
  updatedAt: string
}

type PublicTableRow = {
  game: string
  code: string
  host_id: string
  players: PublicPlayer[] | null
  options: OptionValues | null
  settings: unknown
  created_at: string
  updated_at: string
}

/** How lately somebody who sits at a public lobby must have been seen for it to be listed: the page of a lobby asks the table again every few seconds (a tab in the background at least once a minute), and a lobby its people walked away from stops being offered. */
export const PUBLIC_ALIVE_MS = 3 * 60 * 1000

const ALIVE = `${Math.round(PUBLIC_ALIVE_MS / 1000)} seconds`

/** How many public lobbies a list holds at the most. */
export const PUBLIC_TABLES_MAX = 50

/**
 * The public lobbies of a game, or of every game when none is given, the newest first (`public_tables`, migration 0014): the tables that wait for players, that their host made public, that somebody who sits at them was seen at lately (`PUBLIC_ALIVE_MS`)
 * and that were written within `TABLE_IDLE_MS`. Never throws: a list is a convenience, and a project where the migration is not applied yet, or a database that cannot answer, lists none (a failure is logged).
 */
export async function readPublicTables(game: string | null = null, limit: number = PUBLIC_TABLES_MAX): Promise<PublicTable[]> {
  try {
    const { data, error } = await supabaseAdmin().rpc("public_tables", { p_game: game, p_alive: ALIVE, p_idle: IDLE, p_limit: limit })
    if (error) {
      if (!isMissingFunction(error) && !isMissingColumn(error)) console.error("The public tables could not be read", { game }, error.code, error.message)
      return []
    }
    return ((data ?? []) as PublicTableRow[]).map((row) => ({
      game: row.game,
      code: row.code,
      hostId: row.host_id,
      players: row.players ?? [],
      options: row.options ?? {},
      settings: parseTableSettings(row.settings),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))
  } catch (error) {
    console.error("The public tables could not be read", { game }, error instanceof Error ? error.message : error)
    return []
  }
}

/** What `readOpenedLately` has counted, by game and mode, with when: a count is good for `OPENED_CACHE_MS`. */
const openedCache = new Map<string, { at: number; count: number }>()
const OPENED_CACHE_MS = 10 * 60 * 1000

/**
 * How many public tables of a game were opened in the last `days` days, ranked or not: each is somebody who wanted to play it, which the estimate of a search's wait is made from (`estimateWait` of `lib/quick-play.ts`). Counted by the database (no row is read), kept ten minutes
 * by the instance, since a search asks every few seconds. Null when it cannot be read: the search then says no estimate.
 */
export async function readOpenedLately(game: string, ranked: boolean, days: number, now: number = Date.now()): Promise<number | null> {
  const key = `${game}:${ranked ? "ranked" : "normal"}:${days}`
  const cached = openedCache.get(key)
  if (cached && now - cached.at < OPENED_CACHE_MS) return cached.count
  try {
    const since = new Date(now - days * 24 * 60 * 60 * 1000).toISOString()
    const { count, error } = await supabaseAdmin().from("games").select("code", { count: "exact", head: true }).eq("game", game).eq("ranked", ranked).eq("settings->>visibility", "public").gte("created_at", since)
    if (error) {
      if (!isMissingColumn(error)) console.error("The tables opened lately could not be counted", { game }, error.code, error.message)
      return null
    }
    if (openedCache.size > 500) openedCache.clear()
    openedCache.set(key, { at: now, count: count ?? 0 })
    return count ?? 0
  } catch (error) {
    console.error("The tables opened lately could not be counted", { game }, error instanceof Error ? error.message : error)
    return null
  }
}
