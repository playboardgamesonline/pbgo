import "server-only"
import type { GameStatus, PublicPlayer } from "../lib/game-types"
import { parseTableSettings } from "../lib/table-settings"
import { TABLE_IDLE_MS } from "./games"
import { loadMemberCount, loadOnlinePlayerCount } from "./stats"
import { supabaseAdmin } from "./supabase"

/**
 * What is happening on the whole site right now, every game together, for the gamemaster's Live page (`/gamemaster/live`): the players online, the tables that are open or being played and what the day has
 * seen so far. Read with the service role on each request, never cached: the page asks for it again every few seconds.
 */

/** A seat counts as here when its table saw it in this window, as `online_player_count()` counts a player online (migration 0005). */
export const PRESENT_MS = 2 * 60 * 1000

export type LiveSeat = {
  id: string
  nickname: string
  /** The member's tag (`Alex#0042`); none for a guest */
  tag: number | null
  member: boolean
  /** Seen by the table in the last `PRESENT_MS` */
  present: boolean
  /** Left the game in progress: the server plays the seat */
  left: boolean
  host: boolean
}

export type LiveTable = {
  game: string
  code: string
  status: GameStatus
  ranked: boolean
  visibility: "public" | "private"
  /** Opened by the leader of a group for the group */
  party: boolean
  pace: string | null
  /** Seats the lobby is set for, when it says */
  seats: number | null
  players: LiveSeat[]
  createdAt: string
  startedAt: string | null
  /** The last move or join (presence does not write it) */
  updatedAt: string
  /** The last time any seat of it was seen */
  lastSeenAt: string | null
  /** Someone sits at it now (a seat seen in the last `PRESENT_MS`) */
  active: boolean
  /** Games it finished (a rematch is one more), as `game_results` recorded them */
  finished: number
}

export type LiveOverview = {
  at: string
  /** `online_player_count()`: members on the site or at a table, and guests at a table; null when it cannot be counted */
  online: number | null
  /** Members whose tab beat in the last two minutes */
  membersOnSite: number
  /** Seats seen at a table in the last two minutes (a person at two tables counts twice) */
  seatedNow: number
  members: number | null
  /** Tables not over and written in the last `TABLE_IDLE_MS`, the playing ones first, the newest first */
  tables: LiveTable[]
  /** The other tables written in the last `RECENT_MS` (finished, given up, lobbies left open), the latest written first */
  recent: LiveTable[]
  /**
   * The day in Paris: `played` is every game finished today (`game_results`: a finished table forgets its `started_at`, and a rematch is a game
   * of its own) and every game being played now; `players` the people seated at a table that was played today.
   */
  today: { created: number; played: number; finished: number; inProgress: number; players: number }
}

type Row = {
  game: string
  code: string
  status: LiveTable["status"]
  host_id: string
  players: PublicPlayer[] | null
  seen: Record<string, string> | null
  member_ids: Record<string, string> | null
  ranked: boolean | null
  settings: unknown
  created_at: string
  started_at: string | null
  updated_at: string
}

type DayRow = { status: GameStatus; players: PublicPlayer[] | null; created_at: string; updated_at: string }

type ResultRow = { game: string; table_created_at: string | null; finished_at: string }

/** How far back the Live page lists the tables that are not live any more */
export const RECENT_MS = 24 * 60 * 60 * 1000

/** How many of them it lists at most */
export const RECENT_LIMIT = 30

const ORDER: Record<LiveTable["status"], number> = { playing: 0, starting: 1, lobby: 2, paused: 3, over: 4 }

/** Midnight in Paris today, as an ISO time: the day of the gamemaster is the owner's. */
export function parisMidnight(now: Date): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  )
  const sinceMidnight = (Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)) * 1000 + now.getMilliseconds()
  return new Date(now.getTime() - sinceMidnight).toISOString()
}

/** A row of `games` as the Live page shows it. Pure, for the tests. */
export function liveTableOf(row: Row, now: number, finished = 0): LiveTable {
  const seen = row.seen ?? {}
  const members = row.member_ids ?? {}
  const settings = parseTableSettings(row.settings)
  const players = (row.players ?? []).map(
    (p): LiveSeat => ({
      id: p.id,
      nickname: p.nickname,
      tag: typeof p.tag === "number" ? p.tag : null,
      member: typeof p.tag === "number" || p.id in members,
      present: !p.left && seen[p.id] !== undefined && now - Date.parse(seen[p.id]) <= PRESENT_MS,
      left: p.left === true,
      host: p.id === row.host_id,
    }),
  )
  const times = Object.values(seen)
    .map((t) => Date.parse(t))
    .filter(Number.isFinite)
  const lastSeen = times.length ? Math.max(...times) : null
  return {
    game: row.game,
    code: row.code,
    status: row.status,
    ranked: row.ranked === true || settings.ranked === true,
    visibility: settings.visibility ?? "private",
    party: settings.party === true,
    pace: settings.pace ?? null,
    seats: typeof settings.seats === "number" ? settings.seats : null,
    players,
    createdAt: row.created_at,
    startedAt: row.started_at,
    updatedAt: row.updated_at,
    lastSeenAt: lastSeen === null ? null : new Date(lastSeen).toISOString(),
    active: row.status !== "over" && players.some((p) => p.present),
    finished,
  }
}

/** A table's key among the results: a result names its table by its game and the moment it was opened (`table_created_at`). */
const resultKey = (game: string, createdAt: string | null) => `${game}\u0000${createdAt === null ? "" : Date.parse(createdAt)}`

/** The figures of the day from its rows. Pure, for the tests. */
export function todayOf(rows: readonly DayRow[], results: readonly ResultRow[], midnight: string): LiveOverview["today"] {
  const from = Date.parse(midnight)
  const today = (t: string | null) => t !== null && Date.parse(t) >= from
  const finished = results.filter((r) => today(r.finished_at)).length
  const inProgress = rows.filter((r) => (r.status === "starting" || r.status === "playing") && today(r.updated_at)).length
  const played = rows.filter((r) => r.status !== "lobby" && today(r.updated_at))
  return {
    created: rows.filter((r) => today(r.created_at)).length,
    played: finished + inProgress,
    finished,
    inProgress,
    players: new Set(played.flatMap((r) => (r.players ?? []).map((p) => p.id))).size,
  }
}

/** The tables in the order the page lists them: someone at it first, then playing before starting before a lobby, then the newest. */
export function sortLiveTables(tables: LiveTable[]): LiveTable[] {
  return [...tables].sort((a, b) => Number(b.active) - Number(a.active) || ORDER[a.status] - ORDER[b.status] || Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

const countOrNull = (load: () => Promise<number>) => load().catch(() => null)

export async function loadLiveOverview(now = new Date()): Promise<LiveOverview> {
  const db = supabaseAdmin()
  const ms = now.getTime()
  const midnight = parisMidnight(now)
  const recentFrom = new Date(ms - RECENT_MS).toISOString()
  const from = midnight < recentFrom ? midnight : recentFrom
  const columns = "game, code, status, host_id, players, seen, member_ids, ranked, settings, created_at, started_at, updated_at"
  const [online, members, presence, open, past, day, results] = await Promise.all([
    countOrNull(loadOnlinePlayerCount),
    countOrNull(loadMemberCount),
    db
      .from("member_presence")
      .select("user_id", { count: "exact", head: true })
      .gte("seen_at", new Date(ms - PRESENT_MS).toISOString()),
    db
      .from("games")
      .select(columns)
      .in("status", ["lobby", "starting", "playing"])
      .gte("updated_at", new Date(ms - TABLE_IDLE_MS).toISOString())
      .order("created_at", { ascending: false })
      .limit(500),
    db
      .from("games")
      .select(columns)
      .gte("updated_at", recentFrom)
      .order("updated_at", { ascending: false })
      .limit(500),
    db.from("games").select("status, players, created_at, updated_at").or(`created_at.gte.${midnight},updated_at.gte.${midnight}`).limit(5000),
    db.from("game_results").select("game, table_created_at, finished_at").neq("end_reason", "abandoned").gte("finished_at", from).limit(5000),
  ])
  for (const r of [presence, open, past, day, results]) if (r.error) throw r.error
  const resultRows = (results.data ?? []) as ResultRow[]
  const rounds = new Map<string, number>()
  for (const r of resultRows) rounds.set(resultKey(r.game, r.table_created_at), (rounds.get(resultKey(r.game, r.table_created_at)) ?? 0) + 1)
  const tableOf = (row: Row) => liveTableOf(row, ms, rounds.get(resultKey(row.game, row.created_at)) ?? 0)
  const tables = sortLiveTables(((open.data ?? []) as Row[]).map(tableOf))
  const listed = new Set(tables.map((t) => `${t.game}/${t.code}`))
  const recent = ((past.data ?? []) as Row[])
    .filter((row) => !listed.has(`${row.game}/${row.code}`))
    .slice(0, RECENT_LIMIT)
    .map(tableOf)
  return {
    at: now.toISOString(),
    online,
    membersOnSite: presence.count ?? 0,
    seatedNow: tables.reduce((n, t) => n + t.players.filter((p) => p.present).length, 0),
    members,
    tables,
    recent,
    today: todayOf((day.data ?? []) as DayRow[], resultRows, midnight),
  }
}
