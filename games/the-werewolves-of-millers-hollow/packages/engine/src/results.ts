import { type PlayerResult, type Results, ranks } from "@pbgo/engine-kit"
import { isOver, winnersOf } from "./machine"
import type { State } from "./types"

/** No lines of score: a game of sides counts no points, and the end screen says who won and who lost, with no place among the losers. */
export const SCORE_LINES = [] as const

/** The end of a game: the winners first, rank 1, every other player after them, sharing the next rank (p. 18); nobody scores points. `null` while the game is on. */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  const won = winnersOf(s)
  // The kit's ranking of the competition: the winners share rank 1, the losers the rank after them all
  const rank = ranks(s.seats.map((_, seat) => (won.includes(seat) ? 1 : 0)), "high")
  const players: PlayerResult[] = s.seats
    .map((playerId, seat) => ({ playerId, total: 0, rank: rank[seat]!, detail: [] }))
    .sort((a, b) => a.rank - b.rank)
  // Nobody won (everybody died): the table lost together
  if (won.length === 0) return { players, winners: [], coop: "lost" }
  return { players, winners: won.map((seat) => s.seats[seat]!) }
}
