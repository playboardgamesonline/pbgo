import { type PlayerResult, type Results, ranks } from "@pbgo/engine-kit"
import { isOver, totalsOf, winnersOf } from "./machine"
import type { State } from "./types"

/** The lines of the score of each player on the end screen, in this order: their words are `score.<line>` in the game's Sanity. */
export const SCORE_LINES = ["missed", "missions", "made"] as const

/**
 * The ranking of a finished game: the Pilis, the fewest first (p. 5). Players with the same Pilis share a rank, in seat order. `detail` sums the game up: the Pilis of the missed bets (one for each trick between
 * a bet and the tricks won) and those the missions gave or took back, which add up to the total, and the rounds whose bet was won exactly. Gives `null` while the game is on.
 */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  const totals = totalsOf(s)
  const rank = ranks(totals, "low")
  const players: PlayerResult[] = s.seats
    .map((playerId, seat) => {
      const missed = s.sheet.reduce((sum, row) => sum + Math.abs(row.bets[seat]! - row.tricks[seat]!), 0)
      return {
        playerId,
        total: totals[seat]!,
        rank: rank[seat]!,
        detail: [
          { key: "missed", points: missed },
          { key: "missions", points: totals[seat]! - missed },
          { key: "made", points: s.sheet.filter((row) => row.bets[seat] === row.tricks[seat]).length },
        ],
      }
    })
    // the sort is stable: a tie keeps the seat order
    .sort((a, b) => a.rank - b.rank)
  return { players, winners: winnersOf(s) }
}
