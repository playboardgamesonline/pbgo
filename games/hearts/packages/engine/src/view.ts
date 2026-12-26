import { submittedFlags } from "@pbgo/engine-kit"
import { directionOf, isOver, pointsOf, totalsOf } from "./machine"
import { results } from "./results"
import { legalCards } from "./rules"
import type { PlayerView, State } from "./types"

/** What a player may see: their own hand and pass, what lies on the table, and the tricks each player took (face up in front of them) */
export function playerView(state: State, playerId: string | null): PlayerView {
  const me = state.players.find((player) => player.id === playerId)
  const hasPassed = submittedFlags(state.passes)
  const totals = totalsOf(state)
  return {
    phase: state.phase,
    options: state.options,
    round: state.round,
    direction: directionOf(Math.max(1, state.round), state.players.length),
    me: me ? { id: me.id, hand: me.hand, passed: state.passes[me.id] ?? null, playable: state.phase === "playing" && state.players[state.activePlayer] === me ? legalCards(state, me.hand).map((card) => card.id) : [] } : null,
    players: state.players.map((player, seat) => ({
      id: player.id,
      cardCount: player.hand.length,
      points: totals[seat]!,
      pointsPerRound: player.pointsPerRound,
      roundPoints: player.taken.reduce((sum, card) => sum + pointsOf(card), 0),
      tricks: player.taken.length / state.players.length,
      hasPassed: hasPassed[player.id] ?? false,
    })),
    activePlayerId: state.phase === "playing" ? (state.players[state.activePlayer]?.id ?? null) : null,
    trick: state.trick,
    lastTrick: state.lastTrick,
    heartsBroken: state.heartsBroken,
    tricksPlayed: state.tricksPlayed,
    timer: state.timer === null ? null : { seconds: state.timer.seconds },
    standings: state.players.map((player, seat) => ({ playerId: player.id, score: totals[seat]! })),
    results: isOver(state) ? results(state) : null,
  }
}
