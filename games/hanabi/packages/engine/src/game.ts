import type { GameDefinition } from "@pbgo/engine-kit"
import { FLOW } from "./flow"
import { COLORS } from "./catalogue"
import { debugCommands } from "./debug"
import { progress } from "./machine"
import { OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import type { Action, HanabiEvent, PlayerView, State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, HanabiEvent> = {
  // The moves: `apply`, `step`, `waitingFor`, `isOver` and the play for an absent player
  ...FLOW,
  id: "hanabi",
  name: "Hanabi",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // The lines of the score that the end screen shows for each player of a table that won, one for each firework; their words are `score.<colour>` in the game's Sanity
  scoreLines: COLORS,
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The first player is drawn while the game is set up: the log opens with who plays first
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  view: (state, playerId) => playerView(state, playerId),
  // The share of the draw pile drawn since the deal, the last round counted: the platform shows it as how far the game has come
  progress,
  // For development: play a turn or the game out, and reach a situation of the board at once (the scenarios of the board's sandbox)
  debug: debugCommands,
}
