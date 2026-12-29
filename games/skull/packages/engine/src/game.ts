import type { GameDefinition } from "@pbgo/engine-kit"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { progress } from "./machine"
import { setupStep } from "./setup"
import { type Action, type GameEvent, MAX_PLAYERS, MIN_PLAYERS, type PlayerView, type State } from "./types"
import { playerView } from "./view"

export const GAME: GameDefinition<State, Action, PlayerView, undefined, GameEvent> = {
  ...FLOW,
  id: "skull",
  name: "Skull",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: {},
  scoreLines: [],
  setup: (args) => setupStep(args).state,
  setupStep,
  view: playerView,
  progress,
  debug: debugCommands,
}
