import type { GameDefinition } from "@pbgo/engine-kit"
import { FLOW } from "./flow"
import { MAX_PLAYERS, MIN_PLAYERS } from "./catalogue"
import { debugCommands } from "./debug"
import { progress } from "./machine"
import { OPTIONS } from "./options"
import { setupGame, setupStep } from "./setup"
import type { Action, PlayerView, State, TimeBombEvent } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, TimeBombEvent> = {
  // The moves: `apply`, `step`, `waitingFor`, `isOver` and the play for an absent player
  ...FLOW,
  id: "timebomb",
  name: "TimeBomb",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // No line of score: TimeBomb counts no points, a team wins by an event, so the end screen shows the places only and the engine names no text
  scoreLines: [],
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The roles and the first round are dealt while the game is set up: the log opens with them
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  view: (state, playerId) => playerView(state, playerId),
  // The wires cut over the most a game takes, or the defusing wires found over those in play: the platform shows it as how far the game has come
  progress,
  // For development: play a cut, a round or the game out, and rig the table to reach a situation of the board at once
  debug: debugCommands,
}
