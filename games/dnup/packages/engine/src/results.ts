import { type Results, rankedResults } from "@pbgo/engine-kit"
import { isOver, winnersOf } from "./machine"
import type { State } from "./types"

/** The lines of the score of a player, in the order the end screen shows them; their words are `score.<line>` in the game's Sanity. */
export const SCORE_LINES = ["tokens", "rounds"] as const

/**
 * The ranking of a finished game (the reading validated for the places after the winner): the winner first, then the other players by the letter tokens they
 * hold, players with as many sharing a place (1, 2, 2, 4); at two players the other player is second. The total is what a player won, letter tokens or
 * rounds, and its one line says which. Gives `null` while the game is on.
 */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  const line = s.seats.length === 2 ? "rounds" : "tokens"
  return rankedResults({ seats: s.seats, totals: s.won, wins: "high", winners: winnersOf(s), detail: (seat) => [{ key: line, points: s.won[seat]! }] })
}
