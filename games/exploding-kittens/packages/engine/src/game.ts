import type { GameDefinition } from "@pbgo/engine-kit"
import { debugCommands } from "./debug"
import { flowOf } from "./flow"
import { ORIGINAL_RULES, type Rules } from "./rules"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame } from "./setup"
import type { Action, EkEvent, PlayerView, State } from "./types"
import { playerView } from "./view"

/**
 * The game for @pbgo/core (the `@pbgo/engine-kit` contract), made from the rules of a deck. The Original Edition is `GAME`; a
 * deck with other cards, effects or options passes its own rules.
 */
export function createGame(rules: Rules): GameDefinition<State, Action, PlayerView, undefined, EkEvent> {
  return {
    // The moves: `apply`, `step`, `waitingFor`, `isOver` and the play for an absent player
    ...flowOf(rules),
    id: "exploding-kittens",
    name: "Exploding Kittens",
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    options: rules.options,
    setup: ({ players, options, seed }) => setupGame(rules, { players, options, seed }),
    view: (state, playerId) => playerView(rules, state, playerId),
    debug: debugCommands(rules),
  }
}

export const GAME = createGame(ORIGINAL_RULES)
