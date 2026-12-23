import { partyOf } from "./catalogue"
import { isOver, roleOf, winnersOf } from "./machine"
import type { SecretHitlerPlayerResult, SecretHitlerResults, State } from "./types"

/**
 * The result of a finished game (p. 2): every player of the winning team wins, Hitler with the Fascists, and every player of the other team loses, an executed player included. No points, so every
 * total is 0 and no line of score is given. The winners have rank 1 and the other team shares the rank after them (1, 1, 1, 4, 4 for three winners at five players). Each result carries the player's
 * role and party, for the board. `null` while the game goes on.
 */
export function results(s: State): SecretHitlerResults | null {
  if (!isOver(s)) return null
  const winners = winnersOf(s)
  const players: SecretHitlerPlayerResult[] = s.seats
    .map((playerId, seat) => {
      const role = roleOf(s, seat)
      return { playerId, total: 0, rank: winners.includes(playerId) ? 1 : 1 + winners.length, detail: [], role, party: partyOf(role) }
    })
    // the winners first; the sort is stable, so each team keeps the seat order
    .sort((a, b) => a.rank - b.rank)
  return { players, winners }
}
