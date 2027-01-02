import "server-only"
import { createHash } from "node:crypto"
import type { SearchFind } from "../lib/game-wishes"
import { everyRow } from "./every-row"
import { supabaseAdmin } from "./supabase"

// What visitors look for and the platform does not have, kept where only the server reads and writes it (migration 0044): the games of BoardGameGeek they would like to play here, and the words typed in the search, which name nobody.

/** Who presses: a member by their account, a guest by the random key of their device, of which a hash is kept. */
export type Wisher = { userId: string } | { key: string }

const guestOf = (key: string) => `guest:${createHash("sha256").update(key).digest("hex")}`
const voterOf = (wisher: Wisher) => ("userId" in wisher ? `member:${wisher.userId}` : guestOf(wisher.key))

/** The ids of the games a member would like to play here. */
export async function readWishes(userId: string): Promise<number[]> {
  const { data, error } = await supabaseAdmin().from("game_wishes").select("bgg_id").eq("user_id", userId)
  if (error) throw error
  return (data ?? []).map((row) => Number(row.bgg_id))
}

/** Keeps the wish of a game, once a person. A member who pressed it as a guest on this device (`key`) counts once: the guest's goes. */
export async function addWish(wisher: Wisher, game: { id: number; name: string; year: number | null }, key?: string): Promise<void> {
  const db = supabaseAdmin()
  const { error } = await db.from("game_wishes").upsert({ bgg_id: game.id, voter: voterOf(wisher), user_id: "userId" in wisher ? wisher.userId : null, name: game.name, year: game.year }, { onConflict: "bgg_id,voter", ignoreDuplicates: true })
  if (error) throw error
  if ("userId" in wisher && key) await removeWish({ key }, game.id)
}

/** Takes the wish back: nothing of it stays. */
export async function removeWish(wisher: Wisher, id: number): Promise<void> {
  const { error } = await supabaseAdmin().from("game_wishes").delete().eq("bgg_id", id).eq("voter", voterOf(wisher))
  if (error) throw error
}

/** One more search of these words today (`countedTerm`), and what they found. */
export async function countSearch(term: string, found: SearchFind): Promise<void> {
  const { error } = await supabaseAdmin().rpc("count_search", { p_term: term, p_found: found })
  if (error) throw error
}

export type WantedGame = { id: number; name: string; year: number | null; people: number; members: number }
export type SearchedTerm = { term: string; searches: number; found: SearchFind }

/** What the gamemaster's Searches page shows since a moment: the games people would like, the most wanted first, and the words, the most typed first. The wishes of the accounts of `hidden` are left out. */
export async function loadSearches(since: Date, hidden: ReadonlySet<string>): Promise<{ wanted: WantedGame[]; terms: SearchedTerm[] }> {
  const db = supabaseAdmin()
  type Wish = { bgg_id: number; user_id: string | null; name: string; year: number | null }
  type Term = { term: string; found: SearchFind; searches: number }
  const [wishes, days] = await Promise.all([
    everyRow<Wish>((from, to) => db.from("game_wishes").select("bgg_id, user_id, name, year").gte("created_at", since.toISOString()).order("bgg_id").order("voter").range(from, to)),
    everyRow<Term>((from, to) => db.from("search_terms").select("term, found, searches").gte("day", since.toISOString().slice(0, 10)).order("day").order("term").range(from, to)),
  ])
  const wanted = new Map<number, WantedGame>()
  for (const wish of wishes) {
    if (wish.user_id && hidden.has(wish.user_id)) continue
    const game = wanted.get(wish.bgg_id) ?? { id: wish.bgg_id, name: wish.name, year: wish.year, people: 0, members: 0 }
    game.people += 1
    if (wish.user_id) game.members += 1
    wanted.set(wish.bgg_id, game)
  }
  const terms = new Map<string, SearchedTerm>()
  // The days come in order: what the words found is the latest answer
  for (const { term, found, searches } of days) terms.set(term, { term, found, searches: (terms.get(term)?.searches ?? 0) + searches })
  return {
    wanted: [...wanted.values()].sort((a, b) => b.people - a.people || a.name.localeCompare(b.name)),
    terms: [...terms.values()].sort((a, b) => b.searches - a.searches || a.term.localeCompare(b.term)),
  }
}
