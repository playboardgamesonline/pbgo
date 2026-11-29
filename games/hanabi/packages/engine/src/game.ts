import type { GameDefinition } from "@pbgo/engine-kit"
import { step } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { COLORS } from "./catalogue"
import { debugCommands } from "./debug"
import { isOver, progress, waitingFor } from "./machine"
import { OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { type Action, CLIENT_ACTIONS, type HanabiEvent, type PlayerView, type State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, HanabiEvent> = {
  id: "hanabi",
  name: "Hanabi",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // The lines of the score that the end screen shows for each player of a table that won, one for each firework; their words are `score.<colour>` in the game's Sanity
  scoreLines: COLORS,
  clientActions: CLIENT_ACTIONS,
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The first player is drawn while the game is set up: the log opens with who plays first
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  apply: (state, action) => step(state, action).state,
  // What each move did, for the platform to keep in the log of the table: the state holds none
  step,
  view: (state, playerId) => playerView(state, playerId),
  isOver,
  // The share of the draw pile drawn since the deal, the last round counted: the platform shows it as how far the game has come
  progress,
  // The player of the turn, always one; nobody once the game is over
  waitingFor,
  // Absent player: they play their whole turn, never a `move` or a `shift`
  autoPlayFor,
  autoPlayStep,
  // For development: play a turn or the game out, and reach a situation of the board at once (the scenarios of the board's sandbox)
  debug: debugCommands,
}
