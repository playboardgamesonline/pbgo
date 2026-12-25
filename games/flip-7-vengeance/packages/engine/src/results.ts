import { type Results, rankedResults } from "@pbgo/engine-kit"
import { isOver, totalsOf, winnersOf } from "./machine"
import type { State } from "./types"

/**
 * The ranking of a finished game, Flip 7's (`games/flip-7/packages/engine/src/results.ts`): the totals, best first. Players with the same total
 * share a rank, in seat order. The winner is the one the rules name: the best total at or above the target (a tie for it was played off, round
 * after round, so there is one). Gives `null` while the game is on.
 */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  return rankedResults({
    seats: s.seats,
    totals: totalsOf(s),
    wins: "high",
    winners: winnersOf(s),
    // The words of each line are `score.<key>` in the game's Sanity; `scoreLines` of the definition lists the keys
    detail: (seat) => [
      { key: "rounds", points: s.rounds.length },
      { key: "bestRound", points: Math.max(...s.rounds.map((scores) => scores[seat]!)) },
      { key: "flip7", points: s.stats[seat]!.flip7 },
      { key: "busts", points: s.stats[seat]!.busts },
    ],
  })
}
