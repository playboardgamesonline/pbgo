import { type PlayerResult, type Results, playerAt, ranks, roundsOutcome } from "@pbgo/engine-kit"
import { rulesOf, totalsOf } from "./machine"
import type { State } from "./types"

/**
 * The ranking of a finished game, Flip 7's (`games/flip-7/packages/engine/src/results.ts`): the totals, best first. Players with the same total
 * share a rank, in seat order. The winner is the one the rules name: the best total at or above the target (a tie for it was played off, round
 * after round, so there is one). Gives `null` while the game is on.
 */
export function results(s: State): Results | null {
  const totals = totalsOf(s)
  const outcome = roundsOutcome(totals, rulesOf(s))
  if (!outcome.over) return null
  const rank = ranks(totals, "high")
  const players: PlayerResult[] = s.seats
    .map((playerId, seat) => ({
      playerId,
      total: totals[seat]!,
      rank: rank[seat]!,
      // The words of each line are `score.<key>` in the game's Sanity; `scoreLines` of the definition lists the keys
      detail: [
        { key: "rounds", points: s.rounds.length },
        { key: "bestRound", points: Math.max(...s.rounds.map((scores) => scores[seat]!)) },
        { key: "flip7", points: s.stats[seat]!.flip7 },
        { key: "busts", points: s.stats[seat]!.busts },
      ],
    }))
    // the sort is stable: a tie keeps the seat order
    .sort((a, b) => a.rank - b.rank)
  return { players, winners: outcome.winners.map((seat) => playerAt(s.seats, seat)) }
}
