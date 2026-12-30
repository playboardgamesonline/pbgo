import type { GameDefinition } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { progress } from "./machine"
import { OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupStep } from "./setup"
import type { Action, GameEvent, PlayerView, State } from "./types"
import { playerView } from "./view"

export const GAME: GameDefinition<State, Action, PlayerView, undefined, GameEvent> = {
  ...FLOW,
  id: "the-game",
  name: "The Game",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  scoreLines: ["placed"],
  setup: (args) => setupStep(args).state,
  setupStep,
  view: playerView,
  progress,
  takeBack,
  debug: debugCommands,
}
