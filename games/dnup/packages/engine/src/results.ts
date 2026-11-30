import { type PlayerResult, type Results, ranks } from "@pbgo/engine-kit"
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
  const rank = ranks(s.won, "high")
  const line = s.seats.length === 2 ? "rounds" : "tokens"
  const players: PlayerResult[] = s.seats
    .map((playerId, seat) => ({ playerId, total: s.won[seat]!, rank: rank[seat]!, detail: [{ key: line, points: s.won[seat]! }] }))
    // the sort is stable: a tie keeps the seat order
    .sort((a, b) => a.rank - b.rank)
  return { players, winners: winnersOf(s) }
}
