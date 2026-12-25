import { type PlayerResult, type Results, ranks } from "@pbgo/engine-kit"
import { isOver, winnersOf } from "./machine"
import type { State } from "./types"

/** The lines of the score of each player on the end screen: whether they were still alive. Their words are `score.<line>` in the game's Sanity. */
export const SCORE_LINES = ["alive"] as const

/** The end of a game: the winners first, rank 1, every other player after them (p. 18); nobody scores points. `null` while the game is on. */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  const won = winnersOf(s)
  const totals = s.seats.map((_, seat) => (won.includes(seat) ? 1 : 0))
  const rank = ranks(totals, "high")
  const players: PlayerResult[] = s.seats
    .map((playerId, seat) => ({
      playerId,
      total: totals[seat]!,
      rank: rank[seat]!,
      detail: [{ key: "alive", points: s.alive[seat] ? 1 : 0 }],
    }))
    .sort((a, b) => a.rank - b.rank)
  // Nobody won (everybody died): the table lost together
  if (won.length === 0) return { players, winners: [], coop: "lost" }
  return { players, winners: won.map((seat) => s.seats[seat]!) }
}
