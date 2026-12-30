import type { Results } from "@pbgo/engine-kit"
import { isOver, targetOf, totalsOf, winnersOf } from "./machine"
import { isBusted } from "./scoring"
import type { State } from "./types"

/**
 * The result of a finished game: the winner, then the other players who stayed at the target or under, the highest first, then those who went beyond, the least beyond first (the highest first when everybody did). Equal totals share a
 * place. When nobody wins (every total that counts is shared) it is a draw: everybody is a winner at the first place, which is how the platform records one.
 */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  const totals = totalsOf(s)
  const winners = winnersOf(s)
  const out = (total: number) => isBusted(total, targetOf(s))
  const draw = winners.length === s.seats.length
  // A greater key comes first: the winner, then who is in the game, then who is out
  const allOut = totals.every(out)
  const key = (seat: number) => (winners.includes(s.seats[seat]!) ? 1000 : out(totals[seat]!) && !allOut ? -totals[seat]! : totals[seat]!)
  return {
    players: s.seats
      .map((playerId, seat) => ({
        playerId,
        total: totals[seat]!,
        rank: draw ? 1 : 1 + totals.filter((_, other) => key(other) > key(seat)).length,
        // One line for each round: its words are `score.round` ("Round {n}")
        detail: s.scores.map((points, round) => ({ key: "round", values: { n: round + 1 }, points: points[seat]! })),
      }))
      .sort((a, b) => a.rank - b.rank),
    winners,
  }
}
