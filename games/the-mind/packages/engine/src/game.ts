import type { GameDefinition } from "@pbgo/engine-kit"
import { debugCommands } from "./debug"
import { FLOW, nextDeadline } from "./flow"
import { progress } from "./machine"
import { OPTIONS } from "./options"
import { goalFor, MAX_PLAYERS, MIN_PLAYERS, setupStep } from "./setup"
import type { Action, GameEvent, PlayerView, State } from "./types"
import { playerView } from "./view"

export const GAME: GameDefinition<State, Action, PlayerView, undefined, GameEvent> = {
  ...FLOW,
  nextDeadline,
  id: "the-mind",
  name: "The Mind",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  goalFor,
  scoreLines: ["levels"],
  setup: (args) => setupStep(args).state,
  setupStep,
  view: playerView,
  progress,
  debug: debugCommands,
}
