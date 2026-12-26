import { type GameDefinition, startTimer, systemAction } from "@pbgo/engine-kit"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { isOver, progress } from "./machine"
import { YAMS_OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupStep } from "./setup"
import { type Action, type GameEvent, type PlayerView, type State, TIMEOUT } from "./types"
import { playerView } from "./view"

function begin(state: State, at: number): State {
  const seconds = state.options.turnSeconds
  return { ...state, timer: seconds > 0 && !isOver(state) ? startTimer(at, seconds) : null }
}

/** Yam's: five dice, three rolls a turn, thirteen boxes to fill */
export const yams: GameDefinition<State, Action, PlayerView, undefined, GameEvent> = {
  ...FLOW,
  id: "yams",
  name: "Yam's",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: YAMS_OPTIONS,
  scoreLines: ["upper", "bonus", "lower", "extra"],
  setup: (args) => setupStep(args).state,
  setupStep,
  view: playerView,
  progress,
  begin,
  nextDeadline: (state) => (state.timer !== null && !isOver(state) ? { at: state.timer.endsAt, action: systemAction(TIMEOUT, state.timer.endsAt) } : null),
  debug: debugCommands,
}
