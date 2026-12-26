import { type GameDefinition, startTimer, systemAction } from "@pbgo/engine-kit"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { isOver, progress } from "./machine"
import { TAROT_OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupStep } from "./setup"
import { type Action, type GameEvent, type PlayerView, type State, TIMEOUT } from "./types"
import { playerView } from "./view"

function begin(state: State, at: number): State {
  const seconds = state.options.turnSeconds
  return { ...state, timer: seconds > 0 && !isOver(state) ? startTimer(at, seconds) : null }
}

/** The French Tarot: 78 cards, 3 to 5 players, one taker against the others */
export const tarot: GameDefinition<State, Action, PlayerView, undefined, GameEvent> = {
  ...FLOW,
  id: "tarot",
  name: "Tarot",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: TAROT_OPTIONS,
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
