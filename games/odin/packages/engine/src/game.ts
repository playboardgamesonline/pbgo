import { breakDeadline, type GameDefinition } from "@pbgo/engine-kit"
import { step, takeBack } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { debugCommands } from "./debug"
import { isOver, progress, waitingFor } from "./machine"
import { OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { type Action, CLIENT_ACTIONS, type OdinEvent, type PlayerView, type State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, OdinEvent> = {
  id: "odin",
  name: "Odin",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // The lines of the score that the end screen shows for each player, in this order; their words are `score.<key>` in the game's Sanity
  scoreLines: ["hands", "ended"],
  clientActions: CLIENT_ACTIONS,
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The first deal is dealt while the game is set up: the log opens with it (and, at two players, with the colours out)
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  apply: (state, action) => step(state, action).state,
  // What each move did, for the platform to keep in the log of the table: the state holds none
  step,
  // What a player may take back for a few seconds at a normal table: never a move that showed anybody a card
  takeBack,
  view: (state, playerId) => playerView(state, playerId),
  isOver,
  // The highest total over the 15 points that end the game: the platform shows it as how far the game has come
  progress,
  // The player of the turn; nobody in the break between two deals and once the game is over
  waitingFor,
  // The break between two deals ends with its clock, which deals the next one: nobody presses anything
  nextDeadline: (state) => breakDeadline(state.break),
  // Absent player: they play their whole turn
  autoPlayFor,
  autoPlayStep,
  // For development: play a turn, a round, a deal or the game out, and rig the table to reach a situation of the board at once
  debug: debugCommands,
}
