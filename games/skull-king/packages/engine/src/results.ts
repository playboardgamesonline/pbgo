import { type PlayerResult, type Results, ranks } from "@pbgo/engine-kit"
import { handCount, isOver, totalsOf, winnersOf } from "./machine"
import { bidPoints, cardsFor } from "./scoring"
import type { State } from "./types"

/** The lines of the score of each player on the end screen, in this order (reading 12): their words are `score.<line>` in the game's Sanity. */
export const SCORE_LINES = ["bids", "bonus", "made"] as const

/**
 * The ranking of a finished game: the totals, the highest first (p. 11). Players with the same total share a rank, in seat order. `detail` sums the game up (reading 12): the bid points and the bonus scored,
 * which add up to the total, and the rounds whose bid was made exactly. Gives `null` while the game is on.
 */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  const totals = totalsOf(s)
  const rank = ranks(totals, "high")
  const hands = handCount(s)
  const players: PlayerResult[] = s.seats
    .map((playerId, seat) => ({
      playerId,
      total: totals[seat]!,
      rank: rank[seat]!,
      // The words of each line are `score.<key>` in the game's Sanity; `scoreLines` of the definition lists the keys
      detail: [
        { key: "bids", points: s.sheet.reduce((sum, row, index) => sum + bidPoints(row.bids[seat]!, row.tricks[seat]!, cardsFor(index + 1, hands)), 0) },
        { key: "bonus", points: s.sheet.reduce((sum, row) => sum + row.bonus[seat]!, 0) },
        { key: "made", points: s.sheet.filter((row) => row.bids[seat] === row.tricks[seat]).length },
      ],
    }))
    // the sort is stable: a tie keeps the seat order
    .sort((a, b) => a.rank - b.rank)
  return { players, winners: winnersOf(s) }
}
