import { type GameDefinition, startTimer, systemAction } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { isOver, progress } from "./machine"
import { DEMO_OPTIONS, goalFor } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupStep } from "./setup"
import { type Action, type GameEvent, type PlayerView, type State, TIMEOUT } from "./types"
import { playerView } from "./view"

/** The game goes live: the clock of the first step starts now, and not when the game was set up */
function begin(state: State, at: number): State {
  const seconds = state.options.turnSeconds
  return { ...state, timer: seconds > 0 && !isOver(state) ? startTimer(at, seconds) : null }
}

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const demo: GameDefinition<State, Action, PlayerView, undefined, GameEvent> = {
  // The moves: `apply`, `step`, `waitingFor`, `isOver` and the play for an absent player
  ...FLOW,
  id: "demo",
  name: "La Plus Haute",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: DEMO_OPTIONS,
  // What ends the game, by the speed of the table
  goalFor,
  // The lines of the score of the end screen; their words are `score.<key>` in the game's Sanity
  scoreLines: ["round"],
  setup: (args) => setupStep(args).state,
  setupStep,
  // What a player may take back for a few seconds at a normal table: never a move that told anybody something
  takeBack,
  view: playerView,
  progress,
  begin,
  // The clock of the step (the option `turnSeconds`): when it runs out, the players it waited for are played for. Between two rounds it is the clock of the break
  nextDeadline: (state) => (state.timer !== null && !isOver(state) ? { at: state.timer.endsAt, action: systemAction(TIMEOUT, state.timer.endsAt) } : FLOW.nextDeadline(state)),
  debug: debugCommands,
}
