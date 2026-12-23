import { breakDeadline, type GameDefinition } from "@pbgo/engine-kit"
import { step, takeBack } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { debugCommands } from "./debug"
import { isOver, progress, waitingFor } from "./machine"
import { OPTIONS } from "./options"
import { SCORE_LINES } from "./results"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { type Action, CLIENT_ACTIONS, type DnupEvent, type PlayerView, type State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, DnupEvent> = {
  id: "dnup",
  name: "dnup",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // The lines of the score that the end screen shows for each player: letter tokens at three to five players, rounds won at two; their words are `score.<key>` in the game's Sanity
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
  // The best player's letter tokens, or rounds won, over what wins: the platform shows it as how far the game has come
  progress,
  // The player of the turn: always one player, and nobody in the break between two rounds
  waitingFor,
  // The break between two rounds ends with its clock, which deals the next one: nobody presses anything
  nextDeadline: (state) => breakDeadline(state.break),
  // Absent player: they play the set that sheds the most cards, else add a card to an opponent's set, else rotate their hand; between two rounds they deal
  autoPlayFor,
  autoPlayStep,
  debug: debugCommands,
}
