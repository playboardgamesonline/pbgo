import "server-only"
import { supabaseAdmin } from "./supabase"

// The favourite games of a member, the ones they starred (`starred_games`, migration 0035), read and written by the server only. Another thing than the five games their profile shows (`profiles.favorite_games`, `profiles.ts`), which these are only suggested for.

/** The slugs of the games the member starred, the latest first. */
export async function readStarredGames(userId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin().from("starred_games").select("game").eq("user_id", userId).order("starred_at", { ascending: false }).order("game")
  if (error) throw error
  return (data ?? []).map((row) => String(row.game))
}

/** Stars a game: one that is starred already keeps the day it was. */
export async function starGame(userId: string, game: string): Promise<void> {
  const { error } = await supabaseAdmin().from("starred_games").upsert({ user_id: userId, game }, { onConflict: "user_id,game", ignoreDuplicates: true })
  if (error) throw error
}

/** Takes the star of a game back: nothing happens when it has none. */
export async function unstarGame(userId: string, game: string): Promise<void> {
  const { error } = await supabaseAdmin().from("starred_games").delete().eq("user_id", userId).eq("game", game)
  if (error) throw error
}
