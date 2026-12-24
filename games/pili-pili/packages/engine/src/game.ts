import { breakDeadline, type Deadline, type GameDefinition, OPENING_DEAL_SECONDS, startTimer, systemAction } from "@pbgo/engine-kit"
import { step, takeBack } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { debugCommands } from "./debug"
import { isOver, lookSeconds, progress, waitingFor } from "./machine"
import { OPTIONS } from "./options"
import { SCORE_LINES } from "./results"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { type Action, CLIENT_ACTIONS, HIDE, type PiliPiliEvent, type PlayerView, SHOW, type State } from "./types"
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
  return breakDeadline(state.break)
}

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, PiliPiliEvent> = {
  id: "pili-pili",
  name: "Pili Pili",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // The lines of the score that the end screen shows for each player, in this order; their words are `score.<key>` in the game's Sanity
  scoreLines: SCORE_LINES,
  clientActions: CLIENT_ACTIONS,
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The first round is dealt while the game is set up: the log opens with it
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  apply: (state, action) => step(state, action).state,
  // What each move did, for the platform to keep in the log of the table: the state holds none
  step,
  // What a player may take back for a few seconds at a normal table: never a move that showed anybody a card
  takeBack,
  view: (state, playerId) => playerView(state, playerId),
  isOver,
  // The most Pilis of a player over the 6 that end the game
  progress,
  // The player who bets, everybody who has not chosen in a simultaneous step, the player of the turn; nobody in the break between two rounds
  waitingFor,
  begin,
  nextDeadline,
  // Absent player: a bet, the cards to pass, a partner, a card, a player to swap with, the card to give, or the deal of the next round
  autoPlayFor,
  autoPlayStep,
  // The board's debug panel and the situations of the sandbox (`/pili-pili/preview/play?scenario=<name>`)
  debug: debugCommands,
}
