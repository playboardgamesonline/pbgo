import { isOver, teamOf, winnerOf } from "./machine"
import type { State, TimeBombPlayerResult, TimeBombResults } from "./types"

/**
 * The result of a finished game (rulebook, p. 12): every player of the winning team wins and every other player loses, whoever made the deciding cut. The game counts no points, so every total is 0 and no
 * line of score is given, and the end screen shows the places only. The winners have rank 1 and the other team shares the rank that follows them (1, 1, 1, 4, 4 for three winners at five players): the
 * members of a team share their team's rank. Each result carries the player's team, for the board. Gives `null` while the game goes on.
 */
export function results(s: State): TimeBombResults | null {
  const winner = winnerOf(s)
  if (!isOver(s) || winner === null) return null
  const winners = s.seats.filter((_, seat) => teamOf(s, seat) === winner)
  const players: TimeBombPlayerResult[] = s.seats
    .map((playerId, seat) => ({ playerId, total: 0, rank: winners.includes(playerId) ? 1 : 1 + winners.length, detail: [], team: teamOf(s, seat) }))
    // the winners first; the sort is stable, so each team keeps the seat order
    .sort((a, b) => a.rank - b.rank)
  return { players, winners }
}
