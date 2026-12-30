import { callable, discardable, handfulsOf, openContracts } from "./actions"
import { isOver, totalOf } from "./machine"
import { results } from "./results"
import { legalCards } from "./rules"
import type { PlayerView, State } from "./types"

/** What a player may see: their own hand, the chien once it is shown, what lies on the table and the scores. The partner of the taker at 5 is known to themselves, and to all once the called king is played */
export function playerView(state: State, playerId: string | null): PlayerView {
  const seat = state.players.findIndex((player) => player.id === playerId)
  const me = seat >= 0 ? state.players[seat]! : null
  const active = !isOver(state) && state.phase !== "between" && state.activePlayer === seat
  const partnerShown = state.partner !== null && (state.partnerKnown || state.partner === seat)
  return {
    phase: state.phase,
    options: state.options,
    round: state.round,
    dealerId: state.players[state.dealer]!.id,
    contracts: state.phase === "bidding" ? openContracts(state.contract) : [],
    contract: state.contract,
    takerId: state.taker === null ? null : state.players[state.taker]!.id,
    called: state.called,
    partnerId: partnerShown ? state.players[state.partner!]!.id : null,
    chien: { count: state.chien.length, cards: state.phase === "discarding" ? state.chien : null },
    asideCount: state.phase === "playing" ? state.aside.length : 0,
    me: me
      ? {
          id: me.id,
          hand: me.hand,
          playable: state.phase === "playing" && active ? legalCards(state, seat).map((card) => card.id) : [],
          discardable: state.phase === "discarding" && active ? discardable(me.hand, state.chien.length).map((card) => card.id) : [],
          callable: state.phase === "calling" && active ? callable(state, seat) : [],
          handfuls: active ? handfulsOf(state, seat) : [],
        }
      : null,
    players: state.players.map((player, i) => ({
      id: player.id,
      cardCount: player.hand.length,
      said: state.said[i] ?? null,
      total: totalOf(player.scores),
      scores: player.scores,
      tricks: player.taken.length,
    })),
    handfuls: (state.handfuls ?? []).map((shown) => ({ playerId: state.players[shown.seat]!.id, level: shown.level, cards: shown.cards })),
    slamBy: state.slam == null ? null : state.players[state.slam]!.id,
    activePlayerId: isOver(state) || state.phase === "between" ? null : (state.players[state.activePlayer]?.id ?? null),
    trick: state.trick,
    lastTrick: state.lastTrick,
    tricksPlayed: state.tricksPlayed,
    timer: state.timer === null ? null : { seconds: state.timer.seconds },
    standings: state.players.map((player) => ({ playerId: player.id, score: totalOf(player.scores) })),
    results: isOver(state) ? results(state) : null,
  }
}
