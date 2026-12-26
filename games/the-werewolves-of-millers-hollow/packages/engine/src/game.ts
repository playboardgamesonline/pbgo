import { type GameDefinition, startTimer, systemAction } from "@pbgo/engine-kit"
import { step } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { debugCommands } from "./debug"
import { isOver, progress, secondsOf, waitingFor } from "./machine"
import { OPTIONS } from "./options"
import { SCORE_LINES } from "./results"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { type Action, CLIENT_ACTIONS, type PlayerView, type State, TIMEOUT, type WerewolfEvent } from "./types"
import { chatOf, playerView } from "./view"

/** The game goes live at `at`: the clock of the step it is on starts now, and not when the game was set up. Calling it again starts it again from the later time. */
function begin(state: State, at: number): State {
  if (isOver(state)) return state
  return { ...state, timer: startTimer(at, secondsOf(state)) }
}

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, WerewolfEvent> = {
  id: "the-werewolves-of-millers-hollow",
  name: "The Werewolves of Miller's Hollow",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  scoreLines: SCORE_LINES,
  clientActions: CLIENT_ACTIONS,
  setup: (args) => setupGame(args),
  // The first night begins while the game is set up: the log opens with it
  setupStep,
  apply: (state, action) => step(state, action).state,
  step,
  view: playerView,
  // The table's chat for the living by day; the Werewolves', the Sisters', the Brothers' and the dead's rooms (reading "The rooms of the night")
  chat: chatOf,
  isOver,
  // The share of the players who died
  progress,
  // The living who have not voted or are not ready, the dead Hunter, the dead Sheriff; nobody at night, where who acts is a secret and the clock ends each step
  waitingFor,
  begin,
  // Every step has a clock: at its end the step is played as the rules say for who did not act
  nextDeadline: (state) => (state.timer === null || isOver(state) ? null : { at: state.timer.endsAt, action: systemAction(TIMEOUT, state.timer.endsAt) }),
  autoPlayFor,
  autoPlayStep,
  debug: debugCommands,
}
