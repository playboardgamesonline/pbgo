import type { GameDefinition } from "@pbgo/engine-kit"
import { step } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { MAX_PLAYERS, MIN_PLAYERS } from "./catalogue"
import { debugCommands } from "./debug"
import { isOver, progress, waitingFor } from "./machine"
import { OPTIONS } from "./options"
import { setupGame, setupStep } from "./setup"
import { type Action, CLIENT_ACTIONS, type PlayerView, type SecretHitlerEvent, type State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, SecretHitlerEvent> = {
  id: "secret-hitler",
  name: "Secret Hitler",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  options: OPTIONS,
  // No line of score: Secret Hitler counts no points, a team wins by an event, so the end screen shows the places only and the engine names no text
  scoreLines: [],
  clientActions: CLIENT_ACTIONS,
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The roles are dealt and the night is told while the game is set up: the log opens with them and with the first candidate
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  apply: (state, action) => step(state, action).state,
  // What each move did, for the platform to keep in the log of the table: the state holds none
  step,
  view: (state, playerId) => playerView(state, playerId),
  isOver,
  // The further of the two tracks toward its win
  progress,
  // Every living player who has not voted during a vote, else the one office that acts; nobody once the game is over
  waitingFor,
  // Absent player: a fixed, neutral move (Nein, the first Policy dealt, the first player clockwise)
  autoPlayFor,
  autoPlayStep,
  // For development: play a move, a round or the game out, elect or fail a government, and reach the danger zone, the veto or the last Liberal Policy
  debug: debugCommands,
}
