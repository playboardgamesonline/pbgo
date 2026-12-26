import type { GameDefinition } from "@pbgo/engine-kit"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { progress } from "./machine"
import { SCORE_LINES } from "./results"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import type { Action, OmensEvent, PlayerView, State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, OmensEvent> = {
  ...FLOW,
  id: "omens",
  name: "Présages",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: {},
  scoreLines: SCORE_LINES,
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  view: playerView,
  progress,
  debug: debugCommands,
}
