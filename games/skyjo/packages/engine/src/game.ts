import type { GameDefinition } from "@pbgo/engine-kit"
import { takeBack } from "./actions"
import { FLOW } from "./flow"
import { debugCommands } from "./debug"
import { progress } from "./machine"
import { OPTIONS } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import type { Action, PlayerView, SkyjoEvent, State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, SkyjoEvent> = {
  // The moves: `apply`, `step`, `waitingFor`, `isOver`, the play for an absent player and the clock of the break
  ...FLOW,
  id: "skyjo",
  name: "Skyjo",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // The lines of the score that the end screen shows for each player, in this order; their words are `score.<key>` in the game's Sanity
  scoreLines: ["rounds", "bestRound", "columns", "ended", "doubled"],
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The first round is dealt while the game is set up: the log opens with it
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  // What a player may take back for a few seconds at a normal table: never a move that showed anybody a card
  takeBack,
  view: (state, playerId) => playerView(state, playerId),
  // The highest total over the target: the platform shows it as how far the game has come
  progress,
  debug: debugCommands,
}
