import "server-only"
import { randomUUID } from "node:crypto"
import { after } from "next/server"
import { getAccount } from "@pbgo/accounts/server"
import { TIERS, type Tier } from "@pbgo/ui/ranks"
import type { AgeRulesSource } from "../lib/age-rules"
import type { PlayableGame } from "../lib/binding"
import type { GameStatus } from "../lib/game-types"
import { ESTIMATE_WINDOW_DAYS, estimateWait, matchesWanted, olderLobby, openingSettings, rankLobbies, seated, settleOwn, wantedMaxSeats, wantedPace, type CancelRequest, type Lobby, type PlayCriteria, type PlayMode, type PlayRequest, type PlayState, type PlayTable, type Wanted } from "../lib/quick-play"
import { gameOptions } from "../lib/settings"
import { loadSettings } from "../lib/settings-server"
import { asksSomething, effectiveSettings, modeOf, searchOf, tierOf, type TableSettings, type Viewer } from "../lib/table-settings"
import { ageGateFor, type AgeGate } from "./age-gate"
import { trackAfter } from "./analytics"
import { ApiError } from "./api"
import { normalizeCode } from "./code"
import type { GameRow } from "./games"
import { getOrCreatePlayerId, getPlayerId } from "./player"
import { markSeen } from "./presence"
import { actorOf, profileOf, type Actor } from "./profile"
import { rateLimit } from "./rate-limit"
import { readPlayerStanding } from "./standings"
import { joinTable, leaveLobbies, leaveLobby, openTable, readOwnTables, startWhenFull, type Sitter } from "./table-seat"
import { readTableSettings, visitorLanguage } from "./table-settings"
import { readOpenedLately, readPublicTables, type MemberTable } from "./tables"
import { SEEN_WRITE_EVERY_MS } from "./takeover"

// The search of a visitor who presses Play (PLT-21, phase C). For each game they picked, they sit at a public lobby that waits for players, or open one, so that the first table to fill is the one they play: it begins by itself (`startWhenFull`), and the
// players who play it leave their other lobbies (`leaveOtherLobbies`, when its ready check is done). The browser asks again every few seconds while the search lasts, so that one call does all three things: it begins the search, it keeps the visitor's
// seats alive (a lobby is listed while somebody who sits at it was seen lately) and it says where the tables are. The rules of the choice are in `lib/quick-play.ts`.
//
// A normal search sits the visitor at normal tables, a ranked one at ranked tables, and the two never meet. A ranked table is opened with no helpers, the game's seats, and the tier of the member who opened it, which the others are measured against; it is for
// members only and nothing in it changes (`isLocked`).

/** What the app hands the search in: it needs the games (registry), the age they ask (catalog), which of their options are helpers and which are expansions (catalog), none of which core can read itself. */
export type PlayDeps = {
  ageRules: AgeRulesSource
  /** The game of a slug when it can be played here, else null. */
  loadGame: (slug: string) => Promise<PlayableGame | null>
  /** The keys of the options of a game that are its helpers: a ranked table is opened with them off. */
  helpersOf: (slug: string) => Promise<readonly string[]>
  /** The slugs of the expansions of a game: those that are the key of one of its engine's options are what a search can ask a table to have on. */
  expansionsOf: (slug: string) => Promise<readonly string[]>
}

/** How many lobbies a search tries to sit at in a game before it opens one: the fullest first, and only the ones that were taken by somebody else in the meantime are given up. */
const TRIES = 5

/** What the search knows once, and every game of it uses. */
type Search = {
  deps: PlayDeps
  request: Request
  mode: PlayMode
  /** What the visitor asks of the tables of each game (by slug): the games that ask for nothing are not here. */
  criteria: Readonly<Record<string, PlayCriteria>>
  actor: Actor
  account: Awaited<ReturnType<typeof getAccount>>
  nickname: unknown
  avatar: unknown
  mine: MemberTable[]
  now: number
  /** What the tables that a search of several games opens are marked with (`TableSettings.search`), asked for once and only when one is opened. Null for a search of one game. */
  mark: () => Promise<string | null>
}

/** A table of the search and the seat the visitor has at it (the id of their cookie of the game): the seat is what the events and the keep-alive are for. */
type Found = { table: PlayTable; seat: string; hostId: string }

/** The visitor's seat at a game and the name they sit down under. A guest who gave no nickname cannot sit down (400 `INVALID_NICKNAME`). */
async function sitterFor(search: Search, game: PlayableGame): Promise<Sitter> {
  return { id: await getOrCreatePlayerId(game.slug), profile: profileOf(search.account, { nickname: search.nickname, avatar: search.avatar }), memberId: search.actor.memberId }
}

/** The tier of the visitor in a game: their rank's, the lowest for a guest and for a member who never played it ranked or whose rank cannot be read. */
async function tierIn(search: Search, slug: string): Promise<Tier> {
  if (!search.actor.memberId) return TIERS[0]
  try {
    return tierOf((await readPlayerStanding(search.actor.memberId, slug)).rank)
  } catch (error) {
    console.error("The rank of a member could not be read", { game: slug }, error instanceof Error ? error.message : error)
    return TIERS[0]
  }
}

/** The mark of a search of several games: the one of the tables it opened already, else a new one. */
async function markOf(games: readonly string[], mine: readonly MemberTable[]): Promise<string | null> {
  if (games.length < 2) return null
  const hosted = mine.filter((table) => table.status === "lobby" && table.hostId === table.seat && games.includes(table.game))
  const marks = await Promise.all(hosted.map(async (table) => searchOf((await readTableSettings(table.game, [table.code])).get(table.code), table.hostId)))
  return marks.find((mark) => mark !== null) ?? randomUUID()
}

/** What the visitor is, as far as the lobbies of a game ask: only what one of them asks is looked up (the rank for a ranked search or a lobby that asks one, the language for a lobby that asks one). */
async function viewerIn(search: Search, slug: string, lobbies: readonly Lobby[]): Promise<Viewer> {
  const needsTier = search.mode === "ranked" || lobbies.some((lobby) => lobby.settings.minRank !== undefined)
  const needsLanguage = lobbies.some((lobby) => lobby.settings.language !== undefined)
  const [tier, language] = await Promise.all([needsTier ? tierIn(search, slug) : TIERS[0], needsLanguage ? visitorLanguage() : ("en" as const)])
  return { tier, language }
}

/**
 * What the search wants of the tables of a game: the speed it asks, the most players and the expansions. The expansions a table can have on are those of the game that its engine has an option for and the gamemaster did not hide; of them, the ones asked are on and the others off, and what that
 * comes to once the options are normalized (an expansion that conflicts with another is off) is what the search wants, so that the table it opens is one it finds again.
 */
async function wantedFor(search: Search, game: PlayableGame, options: Parameters<typeof gameOptions>[1]): Promise<Wanted> {
  const criteria = search.criteria[game.slug]
  const engineKeys = Object.keys(game.binding.GAME?.options ?? {})
  const offered = (await search.deps.expansionsOf(game.slug)).filter((id) => engineKeys.includes(id) && !options.hidden.includes(id))
  const asked = new Set(criteria?.expansions ?? [])
  const normalized = gameOptions(game.binding, options, Object.fromEntries(offered.map((id) => [id, asked.has(id)])))
  const maxSeats = wantedMaxSeats(criteria)
  return { pace: wantedPace(search.mode, criteria), offered, expansions: offered.filter((id) => normalized[id] === true), ...(maxSeats !== undefined ? { maxSeats } : {}) }
}

/** The options a search opens a table with: the admin's defaults with the expansions it wants on and the others off, and, for a ranked table, no helpers. */
async function optionsFor(search: Search, game: PlayableGame, wanted: Wanted): Promise<ReturnType<typeof gameOptions>> {
  const defaults = gameOptions(game.binding, (await loadSettings(game)).options, Object.fromEntries(wanted.offered.map((id) => [id, wanted.expansions.includes(id)])))
  if (search.mode !== "ranked") return defaults
  const off = Object.fromEntries((await search.deps.helpersOf(game.slug)).filter((key) => key in defaults).map((key) => [key, false]))
  return { ...defaults, ...off }
}

/** How a table is told to the browser. A table that has begun is as full as it is. */
function tableOf(slug: string, table: { code: string; status: GameStatus; players: readonly { left?: boolean }[] }, settings: TableSettings, maxPlayers: number, opened: boolean): PlayTable {
  const players = table.players.filter((player) => player.left !== true).length
  const status = table.status === "lobby" || table.status === "starting" ? table.status : "playing"
  return { game: slug, code: table.code, status, players, seats: status === "lobby" ? effectiveSettings(settings, maxPlayers).seats : players, mode: modeOf(settings), opened }
}

/** Seats of the last minutes whose last-seen time was written, by instance: a search asks every few seconds, and the seat of a lobby is written every `SEEN_WRITE_EVERY_MS` at most. */
const touched = new Map<string, number>()

/** Records that the visitor is at their table just now (`games.seen`), so that their lobby stays listed while they look. After the response, throttled, never throws. */
function keepAlive(slug: string, table: Pick<MemberTable, "code" | "players">, seat: string): void {
  const now = Date.now()
  const key = `${slug}:${table.code}:${seat}`
  if (now - (touched.get(key) ?? 0) < SEEN_WRITE_EVERY_MS) return
  if (touched.size > 5_000) touched.clear()
  touched.set(key, now)
  try {
    after(() => markSeen({ slug }, { code: table.code, players: table.players, seen: undefined }, seat, now))
  } catch (error) {
    console.error("A seat could not be kept alive", { game: slug }, error instanceof Error ? error.message : error)
  }
}

/** Tries to sit the visitor at a lobby: null when it cannot be done any more (the table filled, began or went, or what it asks is not met, or the age), which sends the search to the next one. A seat that fills the table begins the game. */
async function tryJoin(search: Search, game: PlayableGame, gate: AgeGate, lobby: Lobby, viewer: Viewer, maxPlayers: number): Promise<Found | null> {
  const sitter = await sitterFor(search, game)
  try {
    const { row, added } = await joinTable(game, lobby.code, sitter, { gate, maxPlayers, settings: lobby.settings, viewer: asksSomething(lobby.settings) ? viewer : null })
    const current: GameRow = added ? await startWhenFull(game, row, { id: sitter.id, actor: search.actor }, { ageRules: search.deps.ageRules, settings: lobby.settings }) : row
    keepAlive(game.slug, current, sitter.id)
    return { table: tableOf(game.slug, current, lobby.settings, maxPlayers, false), seat: sitter.id, hostId: current.host_id }
  } catch (error) {
    if (error instanceof ApiError) return null
    throw error
  }
}

/** Opens a lobby of the search: public, at the speed it asks, with the game's seats kept under the most players the search accepts (`openingSettings`). Opening is as limited as opening a table by hand. */
async function open(search: Search, game: PlayableGame, gate: AgeGate, range: { min: number; max: number }, options: Awaited<ReturnType<typeof optionsFor>>, wanted: Wanted): Promise<Found> {
  await rateLimit(game.slug, search.request, "create")
  const sitter = await sitterFor(search, game)
  const mark = await search.mark()
  const settings: TableSettings = { ...openingSettings(search.mode, range, search.mode === "ranked" ? await tierIn(search, game.slug) : TIERS[0], wanted.pace, wanted.maxSeats), ...(mark ? { search: { id: mark, host: sitter.id } } : {}) }
  const row = await openTable(game, sitter, { gate, options, settings, ranked: search.mode === "ranked", maxPlayers: range.max })
  keepAlive(game.slug, row, sitter.id)
  return { table: tableOf(game.slug, row, settings, range.max, true), seat: sitter.id, hostId: row.host_id }
}

/** Whether a lobby is of the kind a search keeps the visitor at: public, of the mode of the search, and played the way the search wants (its speed, its seats and its expansions). */
const isSearchKind = (settings: TableSettings | undefined, options: Readonly<Record<string, unknown>> | undefined, mode: PlayMode, wanted: Wanted, maxPlayers: number): boolean =>
  settings?.visibility === "public" && modeOf(settings) === mode && matchesWanted({ settings, options }, wanted, maxPlayers)

/**
 * Two calls of one visitor at the same moment (two tabs, a press while a call that keeps the search alive is on its way) each find no table of theirs and each open one. Once a table is opened, the visitor's lobbies of the game are read again and the one that stays is the one
 * every call picks (`settleOwn`): a call whose table is not that one leaves it and answers with the other. A failure here leaves a twin for the next call of the search to give up.
 */
async function settleTwins(search: Search, game: PlayableGame, opened: Found, maxPlayers: number, wanted: Wanted): Promise<Found> {
  try {
    const held = (await readOwnTables(search.actor.memberId)).filter((table) => table.game === game.slug && table.status === "lobby")
    if (held.length < 2) return opened
    const kept = await readTableSettings(game.slug, held.map((table) => table.code))
    const { stay, spares } = settleOwn(held.filter((table) => isSearchKind(kept.get(table.code), table.options, search.mode, wanted, maxPlayers)))
    await leaveLobbies(spares)
    if (!stay || stay.code === opened.table.code) return opened
    return { table: tableOf(game.slug, stay, kept.get(stay.code) ?? {}, maxPlayers, false), seat: stay.seat, hostId: stay.hostId }
  } catch (error) {
    console.error("The twins of a lobby could not be settled", { game: game.slug }, error instanceof Error ? error.message : error)
    return opened
  }
}

/** The table of the search for one game: the lobby the visitor sits at already (and, when they sit there alone, the older one they should move to), else one to sit at, else a new one. */
async function searchGame(search: Search, game: PlayableGame): Promise<Found> {
  const settings = await loadSettings(game)
  const { minPlayers, maxPlayers } = settings
  const wanted = await wantedFor(search, game, settings.options)
  const gate = await ageGateFor(search.deps.ageRules, game, search.actor)
  const held = search.mine.filter((table) => table.game === game.slug && table.status === "lobby")
  const [kept, lobbies] = await Promise.all([readTableSettings(game.slug, held.map((table) => table.code)), readPublicTables(game.slug)])
  // The lobbies of the kind a search keeps the visitor at: one, and when two calls of the same moment each opened one, the one that stays is theirs and the others, where they sit alone, are given up (`settleOwn`)
  const { stay: mineHere, spares } = settleOwn(held.filter((table) => isSearchKind(kept.get(table.code), table.options, search.mode, wanted, maxPlayers)))
  await leaveLobbies(spares)
  const viewer = await viewerIn(search, game.slug, lobbies)
  const candidates = rankLobbies(lobbies, { mode: search.mode, viewer: () => viewer, maxOf: () => maxPlayers, wanted: () => wanted, mine: new Set(held.map((table) => `${table.game}:${table.code}`)), now: search.now })

  if (mineHere) {
    const settings = kept.get(mineHere.code) ?? {}
    const here: Lobby = { game: game.slug, code: mineHere.code, players: mineHere.players, settings, createdAt: mineHere.createdAt }
    // Alone at a lobby while an older one has somebody: two searchers who opened a table at the same moment would never meet otherwise
    const better = seated(here) === 1 ? olderLobby(here, candidates) : null
    const moved = better ? await tryJoin(search, game, gate, better, viewer, maxPlayers) : null
    if (moved) {
      await leaveLobby(game, mineHere.code, mineHere.seat)
      return moved
    }
    keepAlive(game.slug, mineHere, mineHere.seat)
    return { table: tableOf(game.slug, mineHere, settings, maxPlayers, false), seat: mineHere.seat, hostId: mineHere.hostId }
  }

  for (const lobby of candidates.slice(0, TRIES)) {
    const joined = await tryJoin(search, game, gate, lobby, viewer, maxPlayers)
    if (joined) return joined
  }
  // Nothing to sit at: a table of the game is opened, if the visitor may sit at it (the age of the game)
  const options = await optionsFor(search, game, wanted)
  gate.assertMay(gate.tableAge(options))
  const opened = await open(search, game, gate, { min: minPlayers, max: maxPlayers }, options, wanted)
  return settleTwins(search, game, opened, maxPlayers, wanted)
}

/**
 * A table of the search that waits, with about how long it may still wait (`estimateWait`): from the public tables of its game and mode opened in the last days, less the one the visitor opened, if they did. A table that has begun, or whose count cannot be read, is told as it is.
 */
async function withEstimate(found: Found): Promise<Found> {
  const { table } = found
  if (table.status !== "lobby") return found
  const opened = await readOpenedLately(table.game, table.mode === "ranked", ESTIMATE_WINDOW_DAYS)
  if (opened === null) return found
  const byOthers = Math.max(0, opened - (found.hostId === found.seat ? 1 : 0))
  return { ...found, table: { ...table, wait: estimateWait(table.seats - table.players, byOthers) } }
}

/** The shortest wait the tables of a search were told, in seconds: the table that should fill first. Undefined when none was told one, or none of them has a number (nobody looked for those games lately). */
function shortestWait(found: readonly Found[]): number | undefined {
  const waits = found.flatMap(({ table }) => (typeof table.wait === "number" ? [table.wait] : []))
  return waits.length > 0 ? Math.min(...waits) : undefined
}

/**
 * Whether the visitor has taken another table since the search began: a lobby of theirs that the browser does not know as one of the search (`known`) and that the search would not keep them at. They opened it, sat down at it or began another search, here or in another tab. A player has
 * one table at a time, and the last one they took is theirs, so the search ends and does not sit them down again.
 */
async function takenElsewhere(search: Search, games: readonly PlayableGame[], known: readonly { game: string; code: string }[]): Promise<boolean> {
  const others = search.mine.filter((table) => table.status === "lobby" && !known.some(({ game, code }) => game === table.game && code === table.code))
  for (const table of others) {
    const game = games.find((one) => one.slug === table.game)
    if (!game) return true
    const { options, maxPlayers } = await loadSettings(game)
    const kept = (await readTableSettings(table.game, [table.code])).get(table.code)
    if (!isSearchKind(kept, table.options, search.mode, await wantedFor(search, game, options), maxPlayers)) return true
  }
  return false
}

/**
 * `POST /api/hub/play`: the visitor looks for a table of each game they picked, in the mode they chose. The answer is the table they sit at for each game (one at most), or the one they are playing when they are in a game: the browser takes them to its board
 * once a table has begun. A player has one table at a time, which may be of several games: the lobbies where they sat that are not of this search are left, and a search whose visitor has taken another table since is over (no table in the answer, `takenElsewhere`). Asking again changes nothing while the tables are as they were, which is how the browser keeps the search alive. Refused: a ranked search for somebody who is not a member (403 `RANKED_MEMBERS_ONLY`), no game that can be played
 * (404 `GAME_NOT_FOUND`) and, when no game could be sat at, the first reason that was given (the age of a game, a guest's missing nickname, the limit on opening tables).
 */
export async function playSearch(deps: PlayDeps, request: Request, input: PlayRequest): Promise<PlayState> {
  const account = await getAccount()
  const actor = actorOf(account)
  if (input.mode === "ranked" && actor.memberId === null) throw new ApiError("RANKED_MEMBERS_ONLY", 403)
  const games = (await Promise.all(input.games.map((slug) => deps.loadGame(slug)))).filter((game): game is PlayableGame => game !== null)
  if (games.length === 0) throw new ApiError("GAME_NOT_FOUND", 404)
  const mine = await readOwnTables(actor.memberId)
  let marked: Promise<string | null> | undefined
  const search: Search = { deps, request, mode: input.mode, criteria: input.criteria ?? {}, actor, account, nickname: input.nickname, avatar: input.avatar, mine, now: Date.now(), mark: () => (marked ??= markOf(games.map((game) => game.slug), mine)) }

  // A visitor who plays, or whose table is in its ready check, is taken there, whatever they look for
  const playing = mine.find((table) => table.status === "starting" || table.status === "playing")
  let found: Found[]
  if (playing) {
    const [settings] = (await readTableSettings(playing.game, [playing.code])).values()
    found = [{ table: tableOf(playing.game, playing, settings ?? {}, playing.players.length, false), seat: playing.seat, hostId: playing.hostId }]
  } else {
    const known = input.poll ? input.tables : undefined
    if (known && (await takenElsewhere(search, games, known))) {
      await leaveLobbies(mine.filter((table) => table.status === "lobby" && known.some(({ game, code }) => game === table.game && code === table.code)))
      return { tables: [] }
    }
    const results = await Promise.allSettled(games.map((game) => searchGame(search, game)))
    found = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []))
    // A game that could not be sat at for a reason of the rules (its age, the limit on opening) is left out; one that failed for another is told
    for (const result of results) if (result.status === "rejected" && !(result.reason instanceof ApiError)) console.error("A game of a search could not be sat at", result.reason instanceof Error ? result.reason.message : result.reason)
    if (found.length === 0) {
      const refused = results.find((result): result is PromiseRejectedResult => result.status === "rejected")
      throw refused?.reason ?? new ApiError("GAME_NOT_FOUND", 404)
    }
    // One table at a time: the lobbies that are not of this search are left, now that it has its tables. One of a game that could not be looked at this time is kept. A page that is older than this rule does not say its tables: its calls leave nothing
    if (!input.poll || known) {
      const missed = new Set(games.filter((_, index) => results[index]!.status === "rejected").map((game) => game.slug))
      await leaveLobbies(mine.filter((table) => table.status === "lobby" && !missed.has(table.game) && !found.some((one) => one.table.game === table.game && one.table.code === table.code)))
    }
    found = await Promise.all(found.map(withEstimate))
    // The same events as the other routes say where a table came from; these say a search began, and that one was matched. The estimate the visitor was shown is kept with the start, to be compared with the wait they had
    const estimate = shortestWait(found)
    if (!input.poll) trackAfter("quick_play_started", found[0]!.seat, { mode: input.mode, games: games.map((game) => game.slug), ...(estimate !== undefined ? { estimate_s: estimate } : {}) })
  }
  const matched = found.find(({ table }) => table.status !== "lobby")
  if (matched && input.waited !== undefined) {
    trackAfter("quick_play_matched", matched.seat, { game: matched.table.game, mode: matched.table.mode, how: matched.hostId === matched.seat ? "opened" : "joined", wait_s: input.waited, players: matched.table.players })
  }
  return { tables: found.map(({ table }) => table) }
}

/**
 * `POST /api/hub/play/cancel`: the visitor stops looking: they leave the lobbies the search sat them at (the ones the browser lists), each with the seat their cookie of that game stands for. A table that has begun is not left this way, and a table they do not
 * sit at changes nothing. Says how many lobbies they left.
 */
export async function playCancel(input: CancelRequest): Promise<{ left: number }> {
  const done = { left: 0, seat: null as string | null }
  await Promise.all(
    input.tables.map(async ({ game, code }) => {
      const id = await getPlayerId(game)
      if (!id) return
      done.seat ??= id
      try {
        if (await leaveLobby({ slug: game }, normalizeCode(code), id)) done.left += 1
      } catch (error) {
        console.error("A lobby of a search could not be left", { game }, error instanceof Error ? error.message : error)
      }
    }),
  )
  if (input.mode && done.seat) trackAfter("quick_play_cancelled", done.seat, { mode: input.mode, games: input.tables.map((table) => table.game), ...(input.waited !== undefined ? { wait_s: input.waited } : {}) })
  return { left: done.left }
}
