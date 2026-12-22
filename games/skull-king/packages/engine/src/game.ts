import { breakDeadline, type GameDefinition } from "@pbgo/engine-kit"
import { step, takeBack } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { debugCommands } from "./debug"
import { isOver, progress, waitingFor } from "./machine"
import { OPTIONS } from "./options"
import { SCORE_LINES } from "./results"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { type Action, CLIENT_ACTIONS, type PlayerView, type SkullKingEvent, type State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, SkullKingEvent> = {
  id: "skull-king",
  name: "Skull King",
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
  // The tricks played over the tricks of ten rounds
  progress,
  // Everybody who has not bid while the bids are open, then the player of the turn; nobody in the break between two rounds
  waitingFor,
  // The break between two rounds ends with its clock, which deals the next one: nobody presses anything
  nextDeadline: (state) => breakDeadline(state.break),
  // Absent player: a bid, a card, or the deal of the next round
  autoPlayFor,
  autoPlayStep,
  // The board's debug panel and the situations of the sandbox (`/skull-king/preview/play?scenario=<name>`)
  debug: debugCommands,
}
