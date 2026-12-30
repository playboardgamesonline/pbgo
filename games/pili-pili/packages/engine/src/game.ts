import { type Deadline, type GameDefinition, OPENING_DEAL_SECONDS, startTimer, systemAction } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { debugCommands } from "./debug"
import { FLOW } from "./flow"
import { lookSeconds, progress } from "./machine"
import { goalFor, OPTIONS } from "./options"
import { SCORE_LINES } from "./results"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { type Action, HIDE, type PiliPiliEvent, type PlayerView, SHOW, type State } from "./types"
import { playerView } from "./view"

/**
 * The game goes live at `at`: a first round of Three seconds or Blind starts the clock of its deal now, as nobody could look while the boards loaded, and the look comes once the table has opened and the hands are dealt. It changes nothing else,
 * and a second call starts the clock again from its own time, so it is harmless to call again.
 */
function begin(state: State, at: number): State {
  if (state.round !== 1 || state.stage !== "bet" || (!state.look && !state.dealClock) || lookSeconds(state) === null || state.bets.some((bet) => bet !== null)) return state
  const begun: State = { ...state, look: false, dealClock: startTimer(at, OPENING_DEAL_SECONDS) }
  delete begun.lookClock
  return begun
}

/** When the game needs the clock next: the end of the deal of Three seconds and Blind, which shows the hands; the end of their look, which hides them; the end of the break between two rounds, which deals the next one. */
function nextDeadline(state: State): Deadline<Action> | null {
  if (state.dealClock) return { at: state.dealClock.endsAt, action: systemAction(SHOW, state.dealClock.endsAt) }
  if (state.lookClock) return { at: state.lookClock.endsAt, action: systemAction(HIDE, state.lookClock.endsAt) }
  return FLOW.nextDeadline(state)
}

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, PiliPiliEvent> = {
  // The moves: `apply`, `step`, `waitingFor`, `isOver`, the play for an absent player and the clock of the break
  ...FLOW,
  id: "pili-pili",
  name: "Pili Pili",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // What ends the game, by the speed of the table
  goalFor,
  // The lines of the score that the end screen shows for each player, in this order; their words are `score.<key>` in the game's Sanity
  scoreLines: SCORE_LINES,
  setup: ({ players, options, seed, goal }) => setupGame({ players, options, seed, goal }),
  // The first round is dealt while the game is set up: the log opens with it
  setupStep: ({ players, options, seed, goal }) => setupStep({ players, options, seed, goal }),
  // What a player may take back for a few seconds at a normal table: never a move that showed anybody a card
  takeBack,
  view: (state, playerId) => playerView(state, playerId),
  // The most Pilis of a player over the 6 that end the game
  progress,
  begin,
  nextDeadline,
  // The board's debug panel and the situations of the sandbox (`/pili-pili/preview/play?scenario=<name>`)
  debug: debugCommands,
}
