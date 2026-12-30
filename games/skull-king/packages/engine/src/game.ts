import type { GameDefinition } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { FLOW } from "./flow"
import { debugCommands } from "./debug"
import { progress } from "./machine"
import { goalFor, OPTIONS } from "./options"
import { SCORE_LINES } from "./results"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import type { Action, PlayerView, SkullKingEvent, State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, SkullKingEvent> = {
  // The moves: `apply`, `step`, `waitingFor`, `isOver`, the play for an absent player and the clock of the break
  ...FLOW,
  id: "skull-king",
  name: "Skull King",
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
  // The tricks played over the tricks of ten rounds
  progress,
  // The board's debug panel and the situations of the sandbox (`/skull-king/preview/play?scenario=<name>`)
  debug: debugCommands,
}
