import type { GameDefinition } from "@pbgo/engine-kit"
import { step } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { MAX_PLAYERS, MIN_PLAYERS } from "./catalogue"
import { debugCommands } from "./debug"
import { isOver, progress, waitingFor } from "./machine"
import { OPTIONS } from "./options"
import { setupGame, setupStep } from "./setup"
import { type Action, CLIENT_ACTIONS, type PlayerView, type State, type TimeBombEvent } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, TimeBombEvent> = {
  id: "time-bomb",
  name: "TimeBomb",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // No line of score: TimeBomb counts no points, a team wins by an event, so the end screen shows the places only and the engine names no text
  scoreLines: [],
  clientActions: CLIENT_ACTIONS,
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The roles and the first round are dealt while the game is set up: the log opens with them
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  apply: (state, action) => step(state, action).state,
  // What each move did, for the platform to keep in the log of the table: the state holds none
  step,
  view: (state, playerId) => playerView(state, playerId),
  isOver,
  // The wires cut over the most a game takes, or the defusing wires found over those in play: the platform shows it as how far the game has come
  progress,
  // The holder of the wire cutters, one player at a time; nobody once the game is over
  waitingFor,
  // Absent player: they cut a wire as the plainest choice has it
  autoPlayFor,
  autoPlayStep,
  // For development: play a cut, a round or the game out, and rig the table to reach a situation of the board at once
  debug: debugCommands,
}
