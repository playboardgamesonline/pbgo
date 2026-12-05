import { breakDeadline, type GameDefinition } from "@pbgo/engine-kit"
import { step } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { debugCommands } from "./debug"
import { isOver, progress, waitingFor } from "./machine"
import { OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { type Action, CLIENT_ACTIONS, type PlayerView, type State, type VengeanceEvent } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract), Flip 7's definition with this game's parts. */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, VengeanceEvent> = {
  id: "flip-7-vengeance",
  name: "Flip 7: With a Vengeance",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // The lines of the score that the end screen shows for each player, in this order; their words are `score.<key>` in the game's Sanity
  scoreLines: ["rounds", "bestRound", "flip7", "busts"],
  clientActions: CLIENT_ACTIONS,
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The first round is dealt while the game is set up: the log opens with it
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  apply: (state, action) => step(state, action).state,
  // What each move did, for the platform to keep in the log of the table: the state holds none
  step,
  view: (state, playerId) => playerView(state, playerId),
  isOver,
  // The best total over the target score: the platform shows it as how far the game has come
  progress,
  // The player of the turn, the holder of a card or the player who steals: always one player, and nobody in the break between two rounds
  waitingFor,
  // The break between two rounds ends with its clock, which deals the next one: nobody presses anything
  nextDeadline: (state) => (state.stack.length === 0 ? breakDeadline(state.break) : null),
  // Absent player: they stay, play the card they hold, or take, swap or discard the first cards they may
  autoPlayFor,
  autoPlayStep,
  // The debug panel and the scenarios of the board's sandbox: the turn, the game, and a card of each kind on top of the draw pile
  debug: debugCommands,
}
