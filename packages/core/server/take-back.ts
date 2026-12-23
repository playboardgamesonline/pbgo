import "server-only"
import { mayTakeBack, TAKE_BACK_MS, type TakeBackRecord } from "../lib/take-back"
import { isMissingFunction, isMissingTable } from "./db-error"
import type { GameRow } from "./games"
import { supabaseAdmin } from "./supabase"

/**
 * The last move of a table that its player can take back (`game_take_back`, migration 0036), as the database keeps it: the state from before the move, for a few seconds. Nothing here is needed to play: a project where the migration is not applied yet,
 * or a database that hiccups, leaves the game going with no move to take back.
 */

type StoredTakeBack = { version: number; player: string; taken: boolean; made_at: string }

const recordOf = (row: StoredTakeBack): TakeBackRecord => ({ player: row.player, version: row.version, at: Date.parse(row.made_at), taken: row.taken })

/** Keeps the state from before the move that made `row`, so that `playerId` can take the move back. The database refuses a ranked table and a second time in a row. Never throws. Call it before the table is served to the player. */
export async function offerTakeBack(slug: string, row: Pick<GameRow, "code" | "version">, playerId: string, before: unknown): Promise<void> {
  try {
    const { error } = await supabaseAdmin().rpc("offer_take_back", { p_game: slug, p_code: row.code, p_version: row.version, p_player: playerId, p_state: before })
    if (error && !isMissingFunction(error)) console.error("A move could not be offered back", { game: slug }, error.code, error.message)
  } catch (error) {
    console.error("A move could not be offered back", { game: slug }, error instanceof Error ? error.message : error)
  }
}

/** The last move that could be taken back, or null. A table that nobody has written to for longer than the window has none and costs no read. Never throws. */
export async function readTakeBack(slug: string, row: Pick<GameRow, "code" | "status" | "updated_at">, now = Date.now()): Promise<TakeBackRecord | null> {
  if (row.status !== "playing" || !row.updated_at || now - Date.parse(row.updated_at) > TAKE_BACK_MS + 1000) return null
  try {
    const { data, error } = await supabaseAdmin().from("game_take_back").select("version, player, taken, made_at").eq("game", slug).eq("code", row.code).maybeSingle()
    if (error) throw error
    return data ? recordOf(data as StoredTakeBack) : null
  } catch (error) {
    if (!isMissingTable(error as { code?: string })) console.error("The move to take back could not be read", { game: slug }, error instanceof Error ? error.message : error)
    return null
  }
}

/** What `playerId` can take back now: the version of the table that their move made, and the state from before it. Null when there is nothing to take back, or no longer. */
export async function takeBackOf(slug: string, code: string, playerId: string, now = Date.now()): Promise<{ version: number; state: unknown } | null> {
  const { data, error } = await supabaseAdmin().from("game_take_back").select("version, player, taken, made_at, state").eq("game", slug).eq("code", code).maybeSingle()
  if (error) {
    if (isMissingTable(error)) return null
    throw error
  }
  const kept = data as (StoredTakeBack & { state: unknown }) | null
  if (!kept?.state || !mayTakeBack(recordOf(kept), kept.version, playerId, now)) return null
  return { version: kept.version, state: kept.state }
}

/** Writes that the move was taken back, which made `row`: everybody is told, the player's next move is final, and the action no longer counts for their experience. Never throws. */
export async function markTakenBack(slug: string, row: Pick<GameRow, "code" | "version">, playerId: string): Promise<void> {
  try {
    const { error } = await supabaseAdmin().rpc("mark_taken_back", { p_game: slug, p_code: row.code, p_version: row.version, p_player: playerId })
    if (error) console.error("A move taken back was not written", { game: slug }, error.code, error.message)
  } catch (error) {
    console.error("A move taken back was not written", { game: slug }, error instanceof Error ? error.message : error)
  }
}
