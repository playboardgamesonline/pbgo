import type { GameDefinition } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { FLOW } from "./flow"
import { debugCommands } from "./debug"
import { progress } from "./machine"
import { goalFor, OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import type { Action, OdinEvent, PlayerView, State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, OdinEvent> = {
  // The moves: `apply`, `step`, `waitingFor`, `isOver`, the play for an absent player and the clock of the break
  ...FLOW,
  id: "odin",
  name: "Odin",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // What ends the game, by the speed of the table
  goalFor,
  // The lines of the score that the end screen shows for each player, in this order; their words are `score.<key>` in the game's Sanity
  scoreLines: ["hands", "ended"],
  setup: ({ players, options, seed, goal }) => setupGame({ players, options, seed, goal }),
  // The first deal is dealt while the game is set up: the log opens with it (and, at two players, with the colours out)
  setupStep: ({ players, options, seed, goal }) => setupStep({ players, options, seed, goal }),
  // What a player may take back for a few seconds at a normal table: never a move that showed anybody a card
  takeBack,
  view: (state, playerId) => playerView(state, playerId),
  // The highest total over the 15 points that end the game: the platform shows it as how far the game has come
  progress,
  // For development: play a turn, a round, a deal or the game out, and rig the table to reach a situation of the board at once
  debug: debugCommands,
}
