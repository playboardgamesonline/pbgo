import "server-only"
import { isTestTable } from "../lib/gamemaster-stats"
import { TREND_DAYS, trendScores } from "../lib/trends"
import { hiddenMembers } from "./dashboard"
import { supabaseAdmin } from "./supabase"

type ResultRow = { game: string; finished_at: string; player_count: number; game_participants: { user_id: string | null }[] | null }

/**
 * How much each game is played now (`trendScores`), counted in the database: the games of the last `TREND_DAYS` that were played to their end, without the ones the owner tried alone (`isTestTable`). Only the totals leave it, never who played. It throws when the database cannot
 * be read; the hub keeps the Studio's order then.
 */
export async function loadTrends(now = new Date()): Promise<Record<string, number>> {
  const since = new Date(now.getTime() - TREND_DAYS * 24 * 3600_000).toISOString()
  const { data, error } = await supabaseAdmin()
    .from("game_results")
    .select("game, finished_at, player_count, game_participants(user_id)")
    .neq("end_reason", "abandoned")
    .gte("finished_at", since)
    // The latest first: should the database cut the answer, what is left out is what weighs the least
    .order("finished_at", { ascending: false })
    .limit(5000)
  if (error) throw error
  const hidden = hiddenMembers()
  const played = ((data ?? []) as ResultRow[]).filter((row) => !isTestTable((row.game_participants ?? []).map((seat) => seat.user_id), hidden))
  return trendScores(
    played.map((row) => ({ game: row.game, finishedAt: row.finished_at, players: row.player_count })),
    now,
  )
}
