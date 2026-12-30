import "server-only"
import { playCounts, type CountedGame, type PlayCount } from "../lib/play-counts"
import { hiddenMembers } from "./dashboard"
import { supabaseAdmin } from "./supabase"

/** The rows asked for at a time: the most the database gives in one answer. */
const PAGE = 1000

type ResultRow = { game: string; game_participants: { user_id: string | null; display_name: string | null }[] | null }

/**
 * How much each game has been played since it opened (`playCounts`), counted in the database over every game played to its end. Only the totals leave it, never who played. It throws when the database cannot be read; the page of the game
 * leaves the line out then.
 */
export async function loadPlayCounts(): Promise<Record<string, PlayCount>> {
  const played: CountedGame[] = []
  for (let start = 0; ; start += PAGE) {
    const { data, error } = await supabaseAdmin()
      .from("game_results")
      .select("game, game_participants(user_id, display_name)")
      .neq("end_reason", "abandoned")
      .order("finished_at", { ascending: true })
      .order("id", { ascending: true })
      .range(start, start + PAGE - 1)
    if (error) throw error
    const rows = (data ?? []) as ResultRow[]
    for (const row of rows) played.push({ game: row.game, seats: (row.game_participants ?? []).map((seat) => ({ userId: seat.user_id, name: seat.display_name })) })
    if (rows.length < PAGE) break
  }
  return playCounts(played, hiddenMembers())
}
