import type { GameDefinition } from "@pbgo/engine-kit"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { progress } from "./machine"
import { MAX_PLAYERS, MIN_PLAYERS, setupStep } from "./setup"
import type { Action, GameEvent, PlayerView, State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). It has no option: the box plays one way */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, GameEvent> = {
  ...FLOW,
  id: "schadenfreude",
  name: "Schadenfreude",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: {},
  scoreLines: ["round"],
  setup: (args) => setupStep(args).state,
  setupStep,
  view: playerView,
  progress,
  debug: debugCommands,
}
