import type { GameDefinition } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { FLOW } from "./flow"
import { debugCommands } from "./debug"
import { progress } from "./machine"
import { goalFor, OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import type { Action, PlayerView, State, VengeanceEvent } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract), Flip 7's definition with this game's parts. */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, VengeanceEvent> = {
  // The moves: `apply`, `step`, `waitingFor`, `isOver`, the play for an absent player and the clock of the break
  ...FLOW,
  id: "flip-7-vengeance",
  name: "Flip 7: With a Vengeance",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // What ends the game, by the speed of the table
  goalFor,
  // The lines of the score that the end screen shows for each player, in this order; their words are `score.<key>` in the game's Sanity
  scoreLines: ["rounds", "bestRound", "flip7", "busts"],
  setup: ({ players, options, seed, goal }) => setupGame({ players, options, seed, goal }),
  // The first round is dealt while the game is set up: the log opens with it
  setupStep: ({ players, options, seed, goal }) => setupStep({ players, options, seed, goal }),
  // What a player may take back for a few seconds at a normal table: never a move that showed anybody a card
  takeBack,
  view: (state, playerId) => playerView(state, playerId),
  // The best total over the target score: the platform shows it as how far the game has come
  progress,
  // The debug panel and the scenarios of the board's sandbox: the turn, the game, and a card of each kind on top of the draw pile
  debug: debugCommands,
}
