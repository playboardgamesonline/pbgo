import { type Results, rankedResults } from "@pbgo/engine-kit"
import { isOver, totalsOf, winnersOf } from "./machine"
import type { State } from "./types"

/**
 * The ranking of a finished game: the totals, lowest first (the lowest wins). Players with the same total share a rank, in seat order.
 * The winners are the ones the rules name: the lowest total once a player has reached the target; a tie for it is shared.
 * Gives `null` while the game is on.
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
      { key: "rounds", points: s.rounds.length },
      { key: "bestRound", points: Math.min(...s.rounds.map((scores) => scores[seat]!)) },
      { key: "columns", points: s.stats[seat]!.columns },
      { key: "ended", points: s.stats[seat]!.ended },
      { key: "doubled", points: s.stats[seat]!.doubled },
    ],
  })
}
