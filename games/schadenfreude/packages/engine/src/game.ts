import type { GameDefinition } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { progress } from "./machine"
import { goalFor, MAX_PLAYERS, MIN_PLAYERS, setupStep } from "./setup"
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
  // What a total may reach, by the speed of the table
  goalFor,
  scoreLines: ["round"],
  setup: (args) => setupStep(args).state,
  setupStep,
  // What a player may take back for a few seconds at a normal table
  takeBack,
  view: playerView,
  progress,
  debug: debugCommands,
}
