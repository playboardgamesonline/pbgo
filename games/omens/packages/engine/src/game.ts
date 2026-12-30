import type { GameDefinition } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { progress } from "./machine"
import { SCORE_LINES } from "./results"
import { goalFor, MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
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
  // The rounds a team has to win, by the speed of the table
  goalFor,
  scoreLines: SCORE_LINES,
  setup: ({ players, options, seed, goal }) => setupGame({ players, options, seed, goal }),
  setupStep: ({ players, options, seed, goal }) => setupStep({ players, options, seed, goal }),
  // What a player may take back for a few seconds at a normal table
  takeBack,
  view: playerView,
  progress,
  debug: debugCommands,
}
