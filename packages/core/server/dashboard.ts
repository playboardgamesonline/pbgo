import "server-only"
import type { PublicPlayer } from "../lib/game-types"
import { isTestTable, lastDays, parseHiddenMembers, perDay } from "../lib/gamemaster-stats"
import { TABLE_IDLE_MS } from "./games"
import { loadMemberCount, loadOnlinePlayerCount } from "./stats"
import { supabaseAdmin } from "./supabase"

/**
 * What the database says for the platform's pages of the gamemaster (`/gamemaster`, its Feedback & bugs, Players and Health): the
 * tables now, the games that ended in a period, the members, the feedback and the bugs, every game together. Read with the service
 * role on each request. The owner's own accounts (`GAMEMASTER_HIDDEN_MEMBERS`) and the tables they tried alone are left out
 * (`isTestTable`), as PostHog's filter of test accounts leaves them out of its figures.
 */

/** A table that is playing or starting and has not moved for this long is stuck: nobody plays it, and nothing closes it before the nightly clean-up. */
export const STUCK_MS = 2 * 3600_000

export const hiddenMembers = () => parseHiddenMembers(process.env.GAMEMASTER_HIDDEN_MEMBERS)

type TableRow = {
  game: string
  code: string
  status: "lobby" | "starting" | "playing" | "over"
  players: PublicPlayer[] | null
  member_ids: Record<string, string> | null
  seen: Record<string, string> | null
  created_at: string
  started_at: string | null
  updated_at: string
}

type ResultRow = {
  game: string
  finished_at: string
  end_reason: "finished" | "abandoned" | "timeout" | "cancelled"
  player_count: number
  duration_s: number | null
  game_participants: { user_id: string | null }[] | null
}

const memberIdsOf = (row: Pick<TableRow, "member_ids">) => Object.values(row.member_ids ?? {})

export type GameNow = { playing: number; lobbies: number }

export type StuckTable = { game: string; code: string; status: string; players: number; updatedAt: string }

export type Now = {
  /** `online_player_count()`, null when it cannot be counted */
  online: number | null
  members: number | null
  /** The tables someone sits at now, by game */
  games: Record<string, GameNow>
  playing: number
  lobbies: number
}

/** A seat counts as here when its table saw it in the last two minutes, as on the Live page. */
const PRESENT_MS = 2 * 60_000

export async function loadNow(now = new Date()): Promise<Now> {
  const ms = now.getTime()
  const hidden = hiddenMembers()
  const [online, members, open] = await Promise.all([
    loadOnlinePlayerCount().catch(() => null),
    loadMemberCount().catch(() => null),
    supabaseAdmin()
      .from("games")
      .select("game, code, status, players, member_ids, seen, created_at, started_at, updated_at")
      .in("status", ["lobby", "starting", "playing"])
      .gte("updated_at", new Date(ms - TABLE_IDLE_MS).toISOString())
      .limit(1000),
  ])
  if (open.error) throw open.error
  const games: Record<string, GameNow> = {}
  let playing = 0
  let lobbies = 0
  for (const row of (open.data ?? []) as TableRow[]) {
    if (isTestTable(memberIdsOf(row), hidden)) continue
    const here = Object.values(row.seen ?? {}).some((t) => ms - Date.parse(t) <= PRESENT_MS)
    if (!here) continue
    const g = (games[row.game] ??= { playing: 0, lobbies: 0 })
    if (row.status === "lobby") {
      g.lobbies++
      lobbies++
    } else {
      g.playing++
      playing++
    }
  }
  return { online, members, games, playing, lobbies }
}

export type GamePeriod = { started: number; finished: number; ended: number; meanDurationS: number | null; meanPlayers: number | null }

export type Period = {
  /** By game: tables started in the period that are still in the database (a table everybody left is deleted), games finished and how long they lasted */
  games: Record<string, GamePeriod>
  started: number
  finished: number
  /** Members and guests who finished a game (each member once; a guest seat is counted each time, a guest has no account) */
  members: number
  guestSeats: number
  signups: number
}

export async function loadPeriod(hours: number, now = new Date()): Promise<Period> {
  const db = supabaseAdmin()
  const since = new Date(now.getTime() - hours * 3600_000).toISOString()
  const hidden = hiddenMembers()
  const [started, results, signups] = await Promise.all([
    db.from("games").select("game, member_ids").gte("started_at", since).limit(10000),
    db.from("game_results").select("game, finished_at, end_reason, player_count, duration_s, game_participants(user_id)").gte("finished_at", since).limit(10000),
    db.from("profiles").select("user_id").gte("created_at", since).limit(10000),
  ])
  for (const r of [started, results, signups]) if (r.error) throw r.error

  const games: Record<string, GamePeriod & { durations: number[]; players: number[] }> = {}
  const game = (slug: string) => (games[slug] ??= { started: 0, finished: 0, ended: 0, meanDurationS: null, meanPlayers: null, durations: [], players: [] })
  let startedCount = 0
  for (const row of (started.data ?? []) as Pick<TableRow, "game" | "member_ids">[]) {
    if (isTestTable(memberIdsOf(row), hidden)) continue
    game(row.game).started++
    startedCount++
  }
  const members = new Set<string>()
  let guestSeats = 0
  let finished = 0
  for (const row of (results.data ?? []) as ResultRow[]) {
    const ids = (row.game_participants ?? []).map((p) => p.user_id)
    if (isTestTable(ids, hidden)) continue
    const g = game(row.game)
    g.ended++
    if (row.end_reason !== "finished") continue
    g.finished++
    finished++
    if (row.duration_s !== null) g.durations.push(row.duration_s)
    g.players.push(row.player_count)
    for (const id of ids) {
      if (id === null) guestSeats++
      else if (!hidden.has(id.toLowerCase())) members.add(id)
    }
  }
  const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null)
  const out: Record<string, GamePeriod> = {}
  for (const [slug, { durations, players, ...g }] of Object.entries(games)) out[slug] = { ...g, meanDurationS: mean(durations), meanPlayers: mean(players) }
  return {
    games: out,
    started: startedCount,
    finished,
    members: members.size,
    guestSeats,
    signups: ((signups.data ?? []) as { user_id: string }[]).filter((p) => !hidden.has(p.user_id.toLowerCase())).length,
  }
}

export type Trend = { days: string[]; games: { date: string; value: number }[]; signups: { date: string; value: number }[] }

/** Games finished and members who signed up, per day (Paris), over the last `count` days. */
export async function loadTrend(count: number, now = new Date()): Promise<Trend> {
  const db = supabaseAdmin()
  const days = lastDays(count, now)
  const since = new Date(now.getTime() - (count + 1) * 24 * 3600_000).toISOString()
  const hidden = hiddenMembers()
  const [results, signups] = await Promise.all([
    db.from("game_results").select("finished_at, end_reason, game_participants(user_id)").gte("finished_at", since).eq("end_reason", "finished").limit(20000),
    db.from("profiles").select("user_id, created_at").gte("created_at", since).limit(20000),
  ])
  for (const r of [results, signups]) if (r.error) throw r.error
  const games = ((results.data ?? []) as Pick<ResultRow, "finished_at" | "game_participants">[]).filter(
    (r) => !isTestTable((r.game_participants ?? []).map((p) => p.user_id), hidden),
  )
  return {
    days,
    games: perDay(
      days,
      games.map((r) => r.finished_at),
    ),
    signups: perDay(
      days,
      ((signups.data ?? []) as { user_id: string; created_at: string }[]).filter((p) => !hidden.has(p.user_id.toLowerCase())).map((p) => p.created_at),
    ),
  }
}

export type Inbox = {
  /** When it was read */
  at: string
  /** Feedback not read yet, by game and type */
  feedback: { game: string; type: string; count: number }[]
  /** Bugs not done, by game and priority */
  bugs: { game: string; priority: string; count: number }[]
  stuck: StuckTable[]
}

const tally = <K extends string>(rows: Record<K | "game", string>[], key: K) => {
  const counts = new Map<string, { game: string; count: number } & Record<K, string>>()
  for (const row of rows) {
    const id = `${row.game}\u0000${row[key]}`
    const entry = counts.get(id) ?? ({ game: row.game, [key]: row[key], count: 0 } as { game: string; count: number } & Record<K, string>)
    entry.count++
    counts.set(id, entry)
  }
  return [...counts.values()].sort((a, b) => b.count - a.count)
}

/** What needs a look: the feedback not read, the bugs still open and the stuck tables, every game together. */
export async function loadInbox(now = new Date()): Promise<Inbox> {
  const db = supabaseAdmin()
  const hidden = hiddenMembers()
  const [feedback, bugs, stuck] = await Promise.all([
    db.from("feedback").select("game, type").eq("status", "new").limit(5000),
    db.from("tasks").select("game, priority").eq("type", "bug").eq("done", false).limit(5000),
    db
      .from("games")
      .select("game, code, status, players, member_ids, updated_at")
      .in("status", ["starting", "playing"])
      .lt("updated_at", new Date(now.getTime() - STUCK_MS).toISOString())
      .order("updated_at", { ascending: true })
      .limit(200),
  ])
  for (const r of [feedback, bugs, stuck]) if (r.error) throw r.error
  return {
    at: now.toISOString(),
    feedback: tally((feedback.data ?? []) as { game: string; type: string }[], "type"),
    bugs: tally((bugs.data ?? []) as { game: string; priority: string }[], "priority"),
    stuck: ((stuck.data ?? []) as Pick<TableRow, "game" | "code" | "status" | "players" | "member_ids" | "updated_at">[])
      .filter((row) => !isTestTable(memberIdsOf(row), hidden))
      .map((row) => ({ game: row.game, code: row.code, status: row.status, players: (row.players ?? []).length, updatedAt: row.updated_at })),
  }
}

export type FeedbackRow = {
  id: string
  game: string
  created_at: string
  type: string
  message: string
  nickname: string | null
  status: string
  page: string | null
}

export type BugRow = { id: string; game: string; text: string; category: string; priority: string; created_at: string }

/** The feedback that is not archived and the bugs not done, every game together, the newest first. */
export async function loadFeedbackAndBugs(): Promise<{ feedback: FeedbackRow[]; bugs: BugRow[] }> {
  const db = supabaseAdmin()
  const [feedback, bugs] = await Promise.all([
    db.from("feedback").select("id, game, created_at, type, message, nickname, status, page").in("status", ["new", "read"]).order("created_at", { ascending: false }).limit(200),
    db.from("tasks").select("id, game, text, category, priority, created_at").eq("type", "bug").eq("done", false).order("created_at", { ascending: false }).limit(200),
  ])
  for (const r of [feedback, bugs]) if (r.error) throw r.error
  return { feedback: (feedback.data ?? []) as FeedbackRow[], bugs: (bugs.data ?? []) as BugRow[] }
}

/** Feedback not read yet, every game together: the counter of the platform's sidebar. Null when it cannot be counted. */
export async function newFeedbackCount(): Promise<number | null> {
  const { count, error } = await supabaseAdmin().from("feedback").select("id", { count: "exact", head: true }).eq("status", "new")
  return error ? null : (count ?? 0)
}

export type PlayerRow = { nickname: string; tag: number; createdAt: string; games: number; lastGameAt: string | null }

export type Players = {
  /** When it was read */
  at: string
  members: number
  /** Members who finished a game in the last 7 and 30 days */
  active7d: number
  active30d: number
  /** Of the members who signed up 8 to 30 days ago, how many finished a game in the last 7 days */
  returning: { cohort: number; back: number }
  latest: PlayerRow[]
  mostActive: PlayerRow[]
}

/** The members: how many, who plays, who comes back, the latest to sign up and the most active of the last 30 days. */
export async function loadPlayers(now = new Date()): Promise<Players> {
  const db = supabaseAdmin()
  const ms = now.getTime()
  const day = 24 * 3600_000
  const hidden = hiddenMembers()
  const [profiles, seats] = await Promise.all([
    db.from("profiles").select("user_id, nickname, tag, created_at").order("created_at", { ascending: false }).limit(10000),
    db
      .from("game_participants")
      .select("user_id, finished_at")
      .not("user_id", "is", null)
      .gte("finished_at", new Date(ms - 30 * day).toISOString())
      .limit(20000),
  ])
  for (const r of [profiles, seats]) if (r.error) throw r.error
  const people = ((profiles.data ?? []) as { user_id: string; nickname: string; tag: number; created_at: string }[]).filter((p) => !hidden.has(p.user_id.toLowerCase()))
  const games = new Map<string, { count: number; last: string; last7: boolean }>()
  for (const s of (seats.data ?? []) as { user_id: string; finished_at: string }[]) {
    const g = games.get(s.user_id) ?? { count: 0, last: s.finished_at, last7: false }
    g.count++
    if (s.finished_at > g.last) g.last = s.finished_at
    if (ms - Date.parse(s.finished_at) <= 7 * day) g.last7 = true
    games.set(s.user_id, g)
  }
  const row = (p: (typeof people)[number]): PlayerRow => ({ nickname: p.nickname, tag: p.tag, createdAt: p.created_at, games: games.get(p.user_id)?.count ?? 0, lastGameAt: games.get(p.user_id)?.last ?? null })
  const cohort = people.filter((p) => {
    const age = ms - Date.parse(p.created_at)
    return age > 8 * day && age <= 30 * day
  })
  return {
    at: now.toISOString(),
    members: people.length,
    active7d: people.filter((p) => games.get(p.user_id)?.last7).length,
    active30d: people.filter((p) => games.has(p.user_id)).length,
    returning: { cohort: cohort.length, back: cohort.filter((p) => games.get(p.user_id)?.last7).length },
    latest: people.slice(0, 15).map(row),
    mostActive: people
      .filter((p) => games.has(p.user_id))
      .map(row)
      .sort((a, b) => b.games - a.games)
      .slice(0, 15),
  }
}
