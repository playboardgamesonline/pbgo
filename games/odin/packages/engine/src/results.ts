import { type PlayerResult, type Results, playerAt, ranks, roundsOutcome } from "@pbgo/engine-kit"
import { totalsOf } from "./machine"
import { END_RULE } from "./scoring"
import type { State } from "./types"

/**
 * The result of a finished game (rulebook, p. 1): the totals, the fewest points first. The players with the fewest points win and share the win; the others are placed
 * by their points, equal points sharing a place (1, 2, 2, 4: the reading validated for the places). `total` is the player's points. Gives `null` while the game is on.
 */
export function results(s: State): Results | null {
  const totals = totalsOf(s)
  const outcome = roundsOutcome(totals, END_RULE)
  if (!outcome.over) return null
  const rank = ranks(totals, END_RULE.wins)
  const players: PlayerResult[] = s.seats
    .map((playerId, seat) => ({
      playerId,
      total: totals[seat]!,
      rank: rank[seat]!,
      // The words of each line are `score.<key>` in the game's Sanity; `scoreLines` of the definition lists the keys
      detail: [
        // the deals played
        { key: "hands", points: s.scores.length },
        // the deals the player ended by playing their last card: the only way to score none
        { key: "ended", points: s.scores.filter((deal) => deal[seat] === 0).length },
      ],
    }))
    // the sort is stable: a tie keeps the seat order
    .sort((a, b) => a.rank - b.rank)
  return { players, winners: outcome.winners.map((seat) => playerAt(s.seats, seat)) }
}
