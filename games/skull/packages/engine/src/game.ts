import type { GameDefinition } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { progress } from "./machine"
import { goalFor, setupStep } from "./setup"
import { type Action, type GameEvent, MAX_PLAYERS, MIN_PLAYERS, type PlayerView, type State } from "./types"
import { playerView } from "./view"

export const GAME: GameDefinition<State, Action, PlayerView, undefined, GameEvent> = {
  ...FLOW,
  id: "skull",
  name: "Skull",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: {},
  // The challenges to win, by the speed of the table
  goalFor,
  scoreLines: [],
  setup: (args) => setupStep(args).state,
  setupStep,
  // What a player may take back for a few seconds at a normal table
  takeBack,
  view: playerView,
  progress,
  debug: debugCommands,
}
