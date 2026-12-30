import "server-only"
import { isTestTable } from "../lib/gamemaster-stats"
import { recentPlayers, TREND_DAYS, trendScores } from "../lib/trends"
import { hiddenMembers } from "./dashboard"
import { supabaseAdmin } from "./supabase"

type ResultRow = { game: string; finished_at: string; player_count: number; game_participants: { user_id: string | null; display_name: string | null }[] | null }

/** What is played now, by game: how much (`trendScores`), which orders the lists, and by how many different people (`recentPlayers`), which the Top 10 of `/games` says. */
export type Trends = { scores: Record<string, number>; players: Record<string, number> }

/**
 * How much each game is played now, and by how many people (`Trends`), counted in the database: the games of the last `TREND_DAYS` that were played to their end, without the ones the owner tried alone (`isTestTable`). Only the totals leave it, never who played. It throws when the database cannot
 * be read; the hub keeps the Studio's order then.
 */
export async function loadTrends(now = new Date()): Promise<Trends> {
  const since = new Date(now.getTime() - TREND_DAYS * 24 * 3600_000).toISOString()
  const { data, error } = await supabaseAdmin()
    .from("game_results")
    .select("game, finished_at, player_count, game_participants(user_id, display_name)")
    .neq("end_reason", "abandoned")
    .gte("finished_at", since)
    // The latest first: should the database cut the answer, what is left out is what weighs the least
    .order("finished_at", { ascending: false })
    .limit(5000)
  if (error) throw error
  const hidden = hiddenMembers()
  const played = ((data ?? []) as ResultRow[]).filter((row) => !isTestTable((row.game_participants ?? []).map((seat) => seat.user_id), hidden))
  return {
    scores: trendScores(
      played.map((row) => ({ game: row.game, finishedAt: row.finished_at, players: row.player_count })),
      now,
    ),
    players: recentPlayers(
      played.map((row) => ({ game: row.game, finishedAt: row.finished_at, seats: (row.game_participants ?? []).map((seat) => ({ userId: seat.user_id, name: seat.display_name })) })),
      now,
    ),
  }
}
