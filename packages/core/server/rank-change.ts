import "server-only"
import { rankOfPoints } from "../lib/ladder"
import { NO_RANK_CHANGE, type RankChange } from "../lib/rank-change"
import { supabaseAdmin } from "./supabase"

/** A user of the database is a uuid. The development demo account (`id: "demo"`, in no database) is not one: it has played nothing, and asking the database for it would only be refused. */
const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Row = Record<string, unknown>

/** What the database embeds of a row it is joined to: one row, or a list of one. */
const joined = (value: unknown): Row => (Array.isArray(value) ? ((value[0] ?? {}) as Row) : value && typeof value === "object" ? (value as Row) : {})

/**
 * What the game that has just ended at a table did to a member's rank points. A game is told by its table (the game and the instant the table was created) and by the instant it ended (migration 0006): the member's latest game of the table
 * that ended after `startedAt`, the instant play began, since a table plays several games (a rematch begins the next one on the same table) and the answer must not be the earlier game's while the new one is not written down yet. Without
 * `startedAt` (the start was never told) it is the latest game of the table. Throws what the database says: the route that asks lets it show as an error and the end screen goes without the points.
 */
export async function readRankChange({ game, userId, tableCreatedAt, startedAt }: { game: string; userId: string; tableCreatedAt: string; startedAt: string | null }): Promise<RankChange> {
  if (!USER_ID.test(userId)) return NO_RANK_CHANGE
  const db = supabaseAdmin()
  let own = db
    .from("game_participants")
    .select("game_result_id, finished_at, game_results!inner(game, table_created_at, ranked)")
    .eq("user_id", userId)
    .eq("game_results.game", game)
    .eq("game_results.table_created_at", tableCreatedAt)
  if (startedAt) own = own.gt("finished_at", startedAt)
  const { data, error } = await own.order("finished_at", { ascending: false }).limit(1)
  if (error) throw error
  const mine = (data as Row[] | null)?.[0]
  if (!mine) return NO_RANK_CHANGE
  // What the game gave in experience is the same whatever the mode: it is read for a normal table too
  const xp = await readActions(String(mine.game_result_id), userId)
  if (joined(mine.game_results).ranked !== true) return { recorded: true, ranked: false, points: null, xp }
  const { data: change, error: changeError } = await db.from("rating_changes").select("points_before, points_after").eq("game_result_id", String(mine.game_result_id)).eq("user_id", userId).maybeSingle()
  if (changeError) throw changeError
  const seats = await readSeatPoints(String(mine.game_result_id))
  if (!change) return { recorded: true, ranked: true, points: null, xp, seats }
  return { recorded: true, ranked: true, points: Number(change.points_after) - Number(change.points_before), rank: rankOfPoints(Number(change.points_after)), xp, seats }
}

/**
 * The rank points that a ranked game gave or took at each seat of the table, for the end screen to write beside every player: the seats of members whose game counted, by the place they sat at. Only the change goes out, never a rating. Empty where it
 * cannot be read: the end screen then writes the visitor's own points alone.
 */
async function readSeatPoints(gameResultId: string): Promise<{ seat: number; points: number }[]> {
  const db = supabaseAdmin()
  const [{ data: seats, error }, { data: changes, error: changesError }] = await Promise.all([
    db.from("game_participants").select("seat, user_id").eq("game_result_id", gameResultId),
    db.from("rating_changes").select("user_id, points_before, points_after").eq("game_result_id", gameResultId),
  ])
  if (error || changesError) return []
  const byUser = new Map(((changes as Row[] | null) ?? []).map((change) => [String(change.user_id), Number(change.points_after) - Number(change.points_before)]))
  return ((seats as Row[] | null) ?? []).flatMap((row) => {
    const points = row.user_id ? byUser.get(String(row.user_id)) : undefined
    return points === undefined || !Number.isFinite(points) ? [] : [{ seat: Number(row.seat), points }]
  })
}

/**
 * The actions a member played in a game that was written down (`game_participants.actions`, migration 0026), which is the experience the game gave them, one point each: what the end screen says as "+N XP". The actions of every seat the account held
 * are added. Null where they cannot be read, for instance where the project has not applied the migration yet: the end screen then says nothing of it, and the rank points it also says are not lost for that.
 */
async function readActions(gameResultId: string, userId: string): Promise<number | null> {
  const { data, error } = await supabaseAdmin().from("game_participants").select("actions").eq("game_result_id", gameResultId).eq("user_id", userId)
  if (error) return null
  const seats = (data as Row[] | null) ?? []
  if (seats.length === 0) return null
  return seats.reduce((total, seat) => total + (Number.isSafeInteger(Number(seat.actions)) && Number(seat.actions) > 0 ? Number(seat.actions) : 0), 0)
}

/**
 * How long the game that has just ended at a table lasted, in seconds: the latest game of the table that ended after `startedAt` (as `readRankChange` tells it), whoever asks. Undefined while the game is not written down, null when its length is not
 * known. A failure is an unknown length: the end screen goes without it.
 */
export async function readGameSeconds({ game, tableCreatedAt, startedAt }: { game: string; tableCreatedAt: string; startedAt: string | null }): Promise<number | null | undefined> {
  let own = supabaseAdmin().from("game_results").select("duration_s").eq("game", game).eq("table_created_at", tableCreatedAt)
  if (startedAt) own = own.gt("finished_at", startedAt)
  const { data, error } = await own.order("finished_at", { ascending: false }).limit(1)
  if (error) return null
  const row = (data as Row[] | null)?.[0]
  return row && (typeof row.duration_s === "number" ? row.duration_s : null)
}

/** When play began at a table (`games.started_at`, migration 0006), null when it was never told or the project has no such column yet: the game is then the table's latest. */
export async function readStartedAt(game: string, code: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin().from("games").select("started_at").eq("game", game).eq("code", code).maybeSingle()
  if (error) return null
  return typeof data?.started_at === "string" ? data.started_at : null
}
