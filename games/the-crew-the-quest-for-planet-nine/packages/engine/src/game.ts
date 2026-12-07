import { breakDeadline, type GameDefinition } from "@pbgo/engine-kit"
import { step } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { debugCommands } from "./debug"
import { OPTIONS } from "./options"
import { SCORE_LINES } from "./results"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { isOver, progress, waitingFor } from "./turns"
import { type Action, CLIENT_ACTIONS, type CrewEvent, type PlayerView, type State } from "./types"
import { playerView } from "./view"

/** The game for @pbgo/core (the `@pbgo/engine-kit` contract). */
export const GAME: GameDefinition<State, Action, PlayerView, undefined, CrewEvent> = {
  id: "the-crew-the-quest-for-planet-nine",
  name: "The Crew: The Quest for Planet Nine",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  // The mission the table plays, 1 to 50; its words are `option.mission.label` and `option.mission.help` in the game's Sanity
  options: OPTIONS,
  // The lines of the score that the end screen shows, in this order; their words are `score.<key>` in the game's Sanity
  scoreLines: SCORE_LINES,
  clientActions: CLIENT_ACTIONS,
  setup: ({ players, options, seed }) => setupGame({ players, options, seed }),
  // The first attempt is dealt while the game is set up: the log opens with it
  setupStep: ({ players, options, seed }) => setupStep({ players, options, seed }),
  apply: (state, action) => step(state, action).state,
  // What each move did, for the platform to keep in the log of the table: the state holds none
  step,
  view: (state, playerId) => playerView(state, playerId),
  isOver,
  // The tasks fulfilled in the attempt going on, or its tricks played in a mission with no task card
  progress,
  // The commander on their steps and on JARVIS's turns, the player of the turn, several players in the window before a trick, a decision of the crew and the distress pass; nobody in the break
  waitingFor,
  // The break after a lost attempt ends with its clock, which deals the next one: nobody presses anything
  nextDeadline: (state) => breakDeadline(state.break),
  // Absent player: a plain legal move, no strategy
  autoPlayFor,
  autoPlayStep,
  // Development only: situations of the board reached by moves of the rules (the panel's buttons, the sandbox's scenarios)
  debug: debugCommands,
}
