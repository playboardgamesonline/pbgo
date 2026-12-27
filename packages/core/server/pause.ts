import "server-only"
import type { PlayableGame } from "../lib/binding"
import { type ResumeState, resumeState } from "../lib/pause"
import { trackAnonymously } from "./analytics"
import { ApiError } from "./api"
import { isMissingColumn } from "./db-error"
import { type GameRow, updateGame } from "./games"
import { supabaseAdmin } from "./supabase"
import { seatedPlayers } from "./table-rules"
import { presentPlayers } from "./takeover"

/**
 * A game that stops and is taken up again later (migration 0043). While it is `paused` its table keeps the state and the seats, no move is taken and no clock runs, and it holds nobody: its players may play something else. The rules:
 *
 * - Any player pauses a game in play and any player takes it up again, once the others are back at the table (`resumeState` of `lib/pause.ts`): a pause that somebody did not want costs one press. A ranked game is never paused.
 * - A game that everybody left with no word (a tab closed, a connection lost) is paused by the first request that looks at it after `DESERTED_MS`, or by the nightly clean-up, so that no clock and no vote plays on for people who are not there.
 *   A ranked game is not, nor one that nobody played a move of, which is no game to come back to.
 * - A game that nobody takes up again within `TABLE_RETENTION_DAYS` is written down as one that was not finished (`retention.ts`).
 */

/** How long nobody has been at a game in play before it is paused for them: long enough for a page that is loaded again or a phone that was put down. */
export const DESERTED_MS = 10 * 60 * 1000

type Table = Pick<GameRow, "status" | "players" | "updated_at"> & { seen?: Record<string, string> | null }

/** The last sign of life of a table: its last move, or the last time one of its players was seen at it. */
export function lastLife(row: Pick<Table, "players" | "seen" | "updated_at">): number {
  const times = [row.updated_at, ...seatedPlayers(row.players).map(({ id }) => row.seen?.[id])].map((at) => Date.parse(at ?? ""))
  return Math.max(0, ...times.filter((at) => !Number.isNaN(at)))
}

/** Whether a game is in play and nobody has been there for `DESERTED_MS`. */
export const isDeserted = (row: Table, now: number): boolean => row.status === "playing" && now - lastLife(row) >= DESERTED_MS

/** Who is back at a paused table, `viewer` included since they are the one asking, and whether the game can go on. */
export function resumeOf(row: Pick<GameRow, "players" | "seen">, viewer: string, now: number): { state: ResumeState; present: string[]; seated: number } {
  const seated = seatedPlayers(row.players)
  const present = presentPlayers(seated, { ...row.seen, [viewer]: new Date(now).toISOString() }, now)
  return { state: resumeState(seated.length, present.length), present, seated: seated.length }
}

/** Whether the database refuses the pause because migration 0043 is not applied: the column is not there, or the status is not one it knows. */
const isMissingPause = (error: unknown): boolean => {
  const code = (error as { code?: string } | null)?.code
  return isMissingColumn({ code }) || code === "23514"
}

/** `updateGame` for a write that pauses: a project where migration 0043 is not applied yet answers 503 `PAUSE_UNAVAILABLE` and the game goes on. */
export async function writePause(...args: Parameters<typeof updateGame>): Promise<GameRow> {
  try {
    return await updateGame(...args)
  } catch (error) {
    if (isMissingPause(error)) throw new ApiError("PAUSE_UNAVAILABLE", 503)
    throw error
  }
}

/** Whether a table that everybody left is a game to come back to: it was played, and not for the rank. */
export const isWorthKeeping = (table: { ranked?: boolean | null; actions?: Record<string, number> | null }): boolean => table.ranked !== true && Object.keys(table.actions ?? {}).length > 0

/**
 * Pauses a game that everybody left (`isDeserted`), from the last sign of life of its table: the first request that looks at it does, as for the ready check, before it could play the deadlines that passed meanwhile. The write is quiet: the
 * table was last played when it was. Never throws: a game that cannot be paused is still a table that can be read, and a failure is logged.
 */
export async function settleDeserted(game: PlayableGame, row: GameRow, now = Date.now()): Promise<GameRow> {
  if (!isDeserted(row, now)) return row
  try {
    const { data, error } = await supabaseAdmin().from("games").select("ranked, actions").eq("game", game.slug).eq("code", row.code).maybeSingle()
    if (error) throw error
    if (!data || !isWorthKeeping(data)) return row
    const outcome = { paused: false }
    const next = await writePause(
      game,
      row.code,
      (current) => {
        outcome.paused = isDeserted(current, now)
        return outcome.paused ? { status: "paused", paused_at: new Date(lastLife(current)).toISOString(), paused_by: null, takeover_votes: [] } : null
      },
      { quiet: true },
    )
    if (outcome.paused) trackAnonymously("game_paused", { game: game.slug, players: seatedPlayers(next.players).length, by: "deserted" })
    return next
  } catch (error) {
    if (!(error instanceof ApiError && error.code === "PAUSE_UNAVAILABLE")) console.error("A game that everybody left could not be paused", { game: game.slug }, error instanceof Error ? error.message : error)
    return row
  }
}
