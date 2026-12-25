import { goalReached, trioNumbers, winnerOf } from "./machine"
import type { State, TrioResults } from "./types"

/** The lines of the score the end screen shows for each player: one per trio won, its words `score.trio` in the game's Sanity ("Trio of {number}"). */
export const SCORE_LINES = ["trio"] as const

/**
 * The end of a finished game (leaflet p. 5): the player who reached the goal wins, and every other player loses. The leaflet gives them no places: the owner's rule
 * (2026-12-25) is that they are ranked by the number of trios they won, equal counts sharing a place (1, 2, 2, 4). The winner is first whatever their count: the 7 trio
 * wins alone. Each player's total is that number; their detail has a line for each trio, in the order won, with its number. The results add how the winner won. Gives `null` while the game goes on.
 */
export function results(s: State): TrioResults | null {
  const winner = winnerOf(s)
  if (winner === null) return null
  const trios = s.seats.map((_, seat) => trioNumbers(s, seat))
  // Better than the player of a seat: the winner, then whoever won more trios
  const ahead = (seat: number) => trios.filter((numbers, other) => other === winner || numbers.length > trios[seat]!.length).length
  return {
    players: s.seats
      .map((playerId, seat) => {
        const numbers = trios[seat]!
        return { playerId, total: numbers.length, rank: seat === winner ? 1 : 1 + ahead(seat), detail: numbers.map((number) => ({ key: "trio", values: { number }, points: 1 })) }
      })
      // the sort is stable: a tie keeps the seat order
      .sort((a, b) => a.rank - b.rank),
    winners: [s.seats[winner]!],
    goal: goalReached(s, winner)!,
  }
}
