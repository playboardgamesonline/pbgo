import "server-only"
import { withoutTests, type ResultIn, type Rows, type SignupIn, type StartIn } from "../lib/gamemaster-analytics"
import { hiddenMembers } from "./dashboard"
import { supabaseAdmin } from "./supabase"

/**
 * The rows the platform's dashboard works its figures out of (`lib/gamemaster-analytics.ts`): the games that ended, the tables that
 * began and the sign-ups of the last nine weeks, without the owner's own accounts and tests. Nine weeks hold the longest period and the
 * one before it (30 days twice) and the eight weeks of sign-ups the dashboard follows. Read with the service role.
 */

export const ROWS_DAYS = 63

type ResultRow = {
  game: string
  finished_at: string
  duration_s: number | null
  player_count: number
  ranked: boolean
  pace: string | null
  end_reason: string
  game_participants: { user_id: string | null }[] | null
}

export async function loadRows(now = new Date()): Promise<Rows> {
  const db = supabaseAdmin()
  const since = new Date(now.getTime() - ROWS_DAYS * 24 * 3600_000).toISOString()
  const [results, starts, signups] = await Promise.all([
    db
      .from("game_results")
      .select("game, finished_at, duration_s, player_count, ranked, pace, end_reason, game_participants(user_id)")
      // The games played to their end: one that was given up is in the history of its players alone
      .neq("end_reason", "abandoned")
      .gte("finished_at", since)
      .order("finished_at", { ascending: true })
      .limit(20000),
    db.from("games").select("game, started_at, member_ids").gte("started_at", since).limit(20000),
    db.from("profiles").select("user_id, created_at").gte("created_at", since).limit(20000),
  ])
  for (const r of [results, starts, signups]) if (r.error) throw r.error
  const rows: Rows = {
    results: ((results.data ?? []) as ResultRow[]).map(
      (r): ResultIn => ({
        game: r.game,
        finishedAt: r.finished_at,
        durationS: r.duration_s,
        players: r.player_count,
        ranked: r.ranked,
        pace: r.pace,
        endReason: r.end_reason,
        seats: (r.game_participants ?? []).map((p) => p.user_id),
      }),
    ),
    starts: ((starts.data ?? []) as { game: string; started_at: string; member_ids: Record<string, string> | null }[]).map(
      (s): StartIn => ({ game: s.game, startedAt: s.started_at, memberIds: Object.values(s.member_ids ?? {}) }),
    ),
    signups: ((signups.data ?? []) as { user_id: string; created_at: string }[]).map((s): SignupIn => ({ userId: s.user_id, createdAt: s.created_at })),
  }
  return withoutTests(rows, hiddenMembers())
}
