import type { GameDefinition } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { FLOW } from "./flow"
import { debugCommands } from "./debug"
import { progress } from "./machine"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame } from "./setup"
import type { Action, CourtisansEvent, PlayerView, State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, CourtisansEvent> = {
  // The moves: `apply`, `step`, `waitingFor`, `isOver` and the play for an absent player
  ...FLOW,
  id: "courtisans",
  name: "Courtisans",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: {},
  // The lines of the score that the end screen shows for each player, in this order; their words are `score.<key>` in the game's Sanity
  scoreLines: ["domain", "missions"],
  setup: ({ players, seed }) => setupGame({ players, seed }),
  // What a player may take back for a few seconds at a normal table: never a move that showed anybody a card
  takeBack,
  view: (state, playerId) => playerView(state, playerId),
  // The cards played out of the cards in play: the platform shows it as how far the game has come
  progress,
  // For development: say that everybody has read their missions, play a turn or the game out
  debug: debugCommands,
}
