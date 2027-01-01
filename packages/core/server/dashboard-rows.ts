import "server-only"
import { withoutTests, type ResultIn, type Rows, type SignupIn, type StartIn } from "../lib/gamemaster-analytics"
import { playerKey, type RecapGame } from "../lib/game-compare"
import { isTestTable } from "../lib/gamemaster-stats"
import { hiddenMembers } from "./dashboard"
import { everyRow } from "./every-row"
import { supabaseAdmin } from "./supabase"

/**
 * The rows the platform's dashboard works its figures out of (`lib/gamemaster-analytics.ts`): the games that ended, the tables that
 * began and the sign-ups, without the owner's own accounts and tests: of the period and the one before it, nine weeks at the least for
 * the eight weeks of sign-ups the dashboard follows. Read whole on each request (`everyRow`) with the service role.
 */

const LEAST_HOURS = 63 * 24

type ResultRow = {
  game: string
  finished_at: string
  duration_s: number | null
  player_count: number
  ranked: boolean
  pace: string | null
  end_reason: string
  game_participants: { user_id: string | null; display_name: string | null }[] | null
}

export async function loadRows(now: Date, hours: number): Promise<Rows> {
  const db = supabaseAdmin()
  const since = new Date(now.getTime() - Math.max(LEAST_HOURS, 2 * hours) * 3600_000).toISOString()
  const [results, starts, signups] = await Promise.all([
    everyRow<ResultRow>((from, to) =>
      db
        .from("game_results")
        .select("game, finished_at, duration_s, player_count, ranked, pace, end_reason, game_participants(user_id, display_name)")
        // The games played to their end: one that was given up is in the history of its players alone
        .neq("end_reason", "abandoned")
        .gte("finished_at", since)
        .order("finished_at")
        .order("id")
        .range(from, to),
    ),
    everyRow<{ game: string; started_at: string; member_ids: Record<string, string> | null }>((from, to) =>
      db.from("games").select("game, started_at, member_ids").gte("started_at", since).order("game").order("code").range(from, to),
    ),
    everyRow<{ user_id: string; created_at: string }>((from, to) => db.from("profiles").select("user_id, created_at").gte("created_at", since).order("user_id").range(from, to)),
  ])
  const rows: Rows = {
    results: results.map(
      (r): ResultIn => ({
        game: r.game,
        finishedAt: r.finished_at,
        durationS: r.duration_s,
        players: r.player_count,
        ranked: r.ranked,
        pace: r.pace,
        endReason: r.end_reason,
        seats: (r.game_participants ?? []).map((p) => p.user_id),
        who: (r.game_participants ?? []).map((p) => playerKey(p.user_id, p.display_name)),
      }),
    ),
    starts: starts.map(
      (s): StartIn => ({ game: s.game, startedAt: s.started_at, memberIds: Object.values(s.member_ids ?? {}) }),
    ),
    signups: signups.map((s): SignupIn => ({ userId: s.user_id, createdAt: s.created_at })),
  }
  return withoutTests(rows, hiddenMembers())
}

type RecapRow = {
  id: string
  game: string
  finished_at: string
  duration_s: number | null
  ranked: boolean
  pace: string | null
  end_reason: string
  coop_outcome: string | null
  game_participants: { seat: number; user_id: string | null; display_name: string | null; rank: number | null; score: number | null; outcome: string }[] | null
}

/** Every game that ended in the last 24 hours, given up or played to its end, with its players and their scores, the latest first; the owner's tests left out. */
export async function loadRecap(now = new Date()): Promise<RecapGame[]> {
  const { data, error } = await supabaseAdmin()
    .from("game_results")
    .select("id, game, finished_at, duration_s, ranked, pace, end_reason, coop_outcome, game_participants(seat, user_id, display_name, rank, score, outcome)")
    .gte("finished_at", new Date(now.getTime() - 24 * 3600_000).toISOString())
    .order("finished_at", { ascending: false })
    .limit(1000)
  if (error) throw error
  const hidden = hiddenMembers()
  return ((data ?? []) as RecapRow[])
    .filter((r) => !isTestTable((r.game_participants ?? []).map((p) => p.user_id), hidden))
    .map((r) => ({
      id: r.id,
      game: r.game,
      endedAt: r.finished_at,
      durationS: r.duration_s,
      ranked: r.ranked,
      pace: r.pace,
      finished: r.end_reason === "finished",
      together: r.coop_outcome === "won" || r.coop_outcome === "lost" ? r.coop_outcome : null,
      players: [...(r.game_participants ?? [])]
        .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || a.seat - b.seat)
        .map((p) => ({ name: p.display_name ?? "Deleted player", member: p.user_id !== null, score: p.score, won: p.outcome === "win" || p.outcome === "coop_win" })),
    }))
}
