import { isOver, pointsOf, teamOf, totalsOf } from "./machine"
import { results } from "./results"
import { legalCards } from "./rules"
import type { PlayerView, State } from "./types"

/** What a player may see: their own hand, the card turned up while the players bid, what lies on the table, and what each team took */
export function playerView(state: State, playerId: string | null): PlayerView {
  const seat = state.players.findIndex((player) => player.id === playerId)
  const me = seat >= 0 ? state.players[seat]! : null
  const totals = totalsOf(state)
  const teamPlayers = [0, 1].map((t) => state.players.filter((_, i) => teamOf(i) === t).map((player) => player.id))
  return {
    phase: state.phase,
    options: state.options,
    round: state.round,
    dealerId: state.players[state.dealer]!.id,
    turned: state.phase === "bidding" ? state.turned : null,
    bidTurn: state.bidTurn,
    trump: state.trump,
    takerId: state.taker === null ? null : state.players[state.taker]!.id,
    me: me ? { id: me.id, hand: me.hand, playable: state.phase === "playing" && state.activePlayer === seat ? legalCards(state, seat).map((card) => card.id) : [], team: teamOf(seat) } : null,
    players: state.players.map((player, i) => ({ id: player.id, team: teamOf(i), cardCount: player.hand.length, said: state.said[i] ?? null, belote: state.belote?.seat === i ? state.belote.played : 0 })),
    activePlayerId: isOver(state) || state.phase === "between" ? null : (state.players[state.activePlayer]?.id ?? null),
    trick: state.trick,
    lastTrick: state.lastTrick,
    tricksPlayed: state.tricksPlayed,
    teams: [0, 1].map((t) => ({
      players: teamPlayers[t]!,
      points: totals[t as 0 | 1],
      pointsPerRound: state.teams[t]!.pointsPerRound,
      roundPoints: state.teams[t]!.taken.reduce((sum, card) => sum + pointsOf(card, state.trump), 0),
      tricks: state.teams[t]!.tricks,
    })),
    timer: state.timer === null ? null : { seconds: state.timer.seconds },
    standings: state.players.map((player, i) => ({ playerId: player.id, score: totals[teamOf(i)] })),
    sharedScores: [0, 1].map((t) => ({ players: teamPlayers[t]!, score: totals[t as 0 | 1] })),
    results: isOver(state) ? results(state) : null,
  }
}
