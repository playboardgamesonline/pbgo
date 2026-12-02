import { goalReached, trioNumbers, winnerOf } from "./machine"
import type { State, TrioResults } from "./types"

/** The lines of the score the end screen shows for each player: one per trio won, its words `score.trio` in the game's Sanity ("Trio of {number}"). */
export const SCORE_LINES = ["trio"] as const

/**
 * The end of a finished game (leaflet p. 5): the player who reached the goal wins, and every other player loses, all at rank 2, with no place between them (the
 * reading validated for "the other players at the end"). Each player's total is the number of trios they won, which decides nothing; their detail has a line
 * for each trio, in the order won, with its number. The results add how the winner won. Gives `null` while the game goes on.
 */
export function results(s: State): TrioResults | null {
  const winner = winnerOf(s)
  if (winner === null) return null
  return {
    players: s.seats.map((playerId, seat) => {
      const numbers = trioNumbers(s, seat)
      return { playerId, total: numbers.length, rank: seat === winner ? 1 : 2, detail: numbers.map((number) => ({ key: "trio", values: { number }, points: 1 })) }
    }),
    winners: [s.seats[winner]!],
    goal: goalReached(s, winner)!,
  }
}
