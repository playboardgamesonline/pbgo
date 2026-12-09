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
  status: Exclude<GameStatus, "over">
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
  today: { created: number; started: number; finished: number; players: number }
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

type DayRow = { status: GameStatus; players: PublicPlayer[] | null; created_at: string; started_at: string | null; updated_at: string }

const ORDER: Record<LiveTable["status"], number> = { playing: 0, starting: 1, lobby: 2 }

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
export function liveTableOf(row: Row, now: number): LiveTable {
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
    active: players.some((p) => p.present),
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
  const [online, members, presence, open, day] = await Promise.all([
    countOrNull(loadOnlinePlayerCount),
    countOrNull(loadMemberCount),
    db
      .from("member_presence")
      .select("user_id", { count: "exact", head: true })
      .gte("seen_at", new Date(ms - PRESENT_MS).toISOString()),
    db
      .from("games")
      .select("game, code, status, host_id, players, seen, member_ids, ranked, settings, created_at, started_at, updated_at")
      .in("status", ["lobby", "starting", "playing"])
      .gte("updated_at", new Date(ms - TABLE_IDLE_MS).toISOString())
      .order("created_at", { ascending: false })
      .limit(500),
    db.from("games").select("status, players, created_at, started_at, updated_at").or(`created_at.gte.${midnight},started_at.gte.${midnight},updated_at.gte.${midnight}`).limit(5000),
  ])
  for (const r of [presence, open, day]) if (r.error) throw r.error
  const tables = sortLiveTables(((open.data ?? []) as Row[]).map((row) => liveTableOf(row, ms)))
  const dayRows = (day.data ?? []) as DayRow[]
  const from = Date.parse(midnight)
  const today = (t: string | null) => t !== null && Date.parse(t) >= from
  const startedToday = dayRows.filter((r) => today(r.started_at))
  return {
    at: now.toISOString(),
    online,
    membersOnSite: presence.count ?? 0,
    seatedNow: tables.reduce((n, t) => n + t.players.filter((p) => p.present).length, 0),
    members,
    tables,
    today: {
      created: dayRows.filter((r) => today(r.created_at)).length,
      started: startedToday.length,
      finished: dayRows.filter((r) => r.status === "over" && r.started_at !== null && today(r.updated_at)).length,
      players: new Set(startedToday.flatMap((r) => (r.players ?? []).map((p) => p.id))).size,
    },
  }
}
