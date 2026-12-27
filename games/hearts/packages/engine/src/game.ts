import { type GameDefinition, startTimer, systemAction } from "@pbgo/engine-kit"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { isOver, progress } from "./machine"
import { HEARTS_OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupStep } from "./setup"
import { type Action, type GameEvent, type PlayerView, type State, TIMEOUT } from "./types"
import { playerView } from "./view"

function begin(state: State, at: number): State {
  const seconds = state.options.turnSeconds
  return { ...state, timer: seconds > 0 && !isOver(state) ? startTimer(at, seconds) : null }
}

/** Hearts: the classic trick-avoiding game of the 52-card deck */
export const hearts: GameDefinition<State, Action, PlayerView, undefined, GameEvent> = {
  ...FLOW,
  id: "hearts",
  name: "Hearts",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: HEARTS_OPTIONS,
  scoreLines: ["round"],
  setup: (args) => setupStep(args).state,
  setupStep,
  view: playerView,
  progress,
  begin,
  // The clock of the step (the option `turnSeconds`); between two rounds, the clock of the break
  nextDeadline: (state) => (state.timer !== null && !isOver(state) ? { at: state.timer.endsAt, action: systemAction(TIMEOUT, state.timer.endsAt) } : FLOW.nextDeadline(state)),
  debug: debugCommands,
}
