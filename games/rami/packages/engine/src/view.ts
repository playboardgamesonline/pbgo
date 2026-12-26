import { isOver, totalOf } from "./machine"
import { results } from "./results"
import type { PlayerView, State } from "./types"

/** What a player may see: their own hand, the top of the discard pile, the melds of the table and how many cards each player holds */
export function playerView(state: State, playerId: string | null): PlayerView {
  const me = state.players.find((player) => player.id === playerId) ?? null
  return {
    phase: state.phase,
    options: state.options,
    round: state.round,
    dealerId: state.players[state.dealer]!.id,
    turnStep: state.turnStep,
    me: me ? { id: me.id, hand: me.hand, opened: me.opened } : null,
    players: state.players.map((player) => ({ id: player.id, cardCount: player.hand.length, opened: player.opened, total: totalOf(player.penalties), penalties: player.penalties })),
    activePlayerId: isOver(state) || state.phase === "between" ? null : (state.players[state.activePlayer]?.id ?? null),
    stockCount: state.stock.length,
    discardTop: state.discard[state.discard.length - 1] ?? null,
    discardCount: state.discard.length,
    melds: state.melds,
    taken: state.taken,
    timer: state.timer === null ? null : { seconds: state.timer.seconds },
    standings: state.players.map((player) => ({ playerId: player.id, score: totalOf(player.penalties) })),
    results: isOver(state) ? results(state) : null,
  }
}
