import { submittedFlags } from "@pbgo/engine-kit"
import { isOver, roundsOf } from "./machine"
import { results } from "./results"
import type { PlayerView, State } from "./types"

/** What a player may see of the state (`null` for a spectator): their own hand and bid, and what is on the table. */
export function playerView(state: State, playerId: string | null): PlayerView {
  const me = state.players.find((j) => j.id === playerId)
  const hasBid = submittedFlags(state.bids)
  return {
    phase: state.phase,
    options: state.options,
    round: state.round,
    rounds: roundsOf(state),
    // my own bid is mine to see, the others' stay hidden until the step is over
    me: me ? { id: me.id, hand: me.hand, bid: state.bids[me.id] ?? null } : null,
    players: state.players.map((j) => ({
      id: j.id,
      cardCount: j.hand.length,
      points: j.pointsPerRound.reduce((a, b) => a + b, 0),
      pointsPerRound: j.pointsPerRound,
      hasBid: hasBid[j.id] ?? false,
      bid: state.phase === "bidding" ? null : (state.bids[j.id] ?? null),
    })),
    activePlayerId: state.phase === "playing" ? (state.players[state.activePlayer]?.id ?? null) : null,
    trick: state.trick,
    lastTrick: state.lastTrick,
    timer: state.timer === null ? null : { seconds: state.timer.seconds },
    standings: state.players.map((j) => ({ playerId: j.id, score: j.pointsPerRound.reduce((a, b) => a + b, 0) })),
    results: isOver(state) ? results(state) : null,
  }
}
