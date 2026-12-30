import { isOver, neededOf, placedOf } from "./machine"
import { results } from "./results"
import { type PlayerView, type State, TOTAL } from "./types"

/** Secret: the hands of the others and the draw pile. The cards under the top of a pile are not looked at again */
export function playerView(state: State, playerId: string | null): PlayerView {
  const me = state.players.find((player) => player.id === playerId)
  const active = state.phase === "playing" ? state.players[state.turn]! : null
  const placed = placedOf(state)
  const needed = neededOf(state)
  return {
    phase: state.phase,
    options: state.options,
    me: me ? { id: me.id, hand: me.hand, canEnd: me === active && state.laid >= needed } : null,
    players: state.players.map(({ id, hand, signals }) => ({ id, cardCount: hand.length, signals })),
    activePlayerId: active?.id ?? null,
    laid: state.laid,
    needed,
    deck: state.deck.length,
    piles: state.piles.map((cards) => ({ top: cards.at(-1) ?? null, under: cards.at(-2) ?? null, count: cards.length })),
    placed,
    sharedScores: [{ players: state.players.map(({ id }) => id), score: placed, of: TOTAL }],
    results: isOver(state) ? results(state) : null,
  }
}
