import { clearedOf, handsNeeded, isOver, levelsOf } from "./machine"
import { results } from "./results"
import { type PlayerView, REWARDS, type State } from "./types"

/** Secret: the hands of the others, and with them who should play next. How many cards each holds is seen by all, as on a table, and so is the lowest card of each while a star shows it */
export function playerView(state: State, playerId: string | null): PlayerView {
  const me = state.players.find((player) => player.id === playerId)
  return {
    phase: state.phase,
    options: state.options,
    me: me ? { id: me.id, hand: me.hand } : null,
    players: state.players.map(({ id, hand, ready, star, against }) => ({ id, cardCount: hand.length, ready, star, against })),
    handsNeeded: handsNeeded(state),
    level: state.level,
    levels: levelsOf(state),
    reward: REWARDS[state.level] ?? null,
    lives: state.lives,
    stars: state.stars,
    pile: { top: state.pile.at(-1) ?? null, under: state.pile.at(-2) ?? null, count: state.pile.length },
    aside: state.aside,
    shown: state.shown ?? [],
    sharedScores: [{ players: state.players.map(({ id }) => id), score: clearedOf(state), of: levelsOf(state) }],
    results: isOver(state) ? results(state) : null,
  }
}
