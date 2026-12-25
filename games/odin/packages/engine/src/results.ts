import { type Results, rankedResults } from "@pbgo/engine-kit"
import { isOver, totalsOf, winnersOf } from "./machine"
import type { State } from "./types"

/**
 * The result of a finished game (rulebook, p. 1): the totals, the fewest points first. The players with the fewest points win and share the win; the others are placed
 * by their points, equal points sharing a place (1, 2, 2, 4: the reading validated for the places). `total` is the player's points. Gives `null` while the game is on.
 */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  return rankedResults({
    seats: s.seats,
    totals: totalsOf(s),
    wins: "low",
    winners: winnersOf(s),
    // The words of each line are `score.<key>` in the game's Sanity; `scoreLines` of the definition lists the keys
    detail: (seat) => [
      // the deals played
      { key: "hands", points: s.scores.length },
      // the deals the player ended by playing their last card: the only way to score none
      { key: "ended", points: s.scores.filter((deal) => deal[seat] === 0).length },
    ],
  })
}
