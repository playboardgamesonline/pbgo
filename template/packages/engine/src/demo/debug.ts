import { FLOW } from "./flow"
import { isOver, waitingFor } from "./machine"
import type { State } from "./types"

/** The debug panel (`GAME.debug`), for development only: the players the game waits for are played for, as absent players would be. */

/** Plays on until `done`, or until the game is over */
function playUntil(state: State, done: (state: State) => boolean): State {
  let s = state
  while (!isOver(s) && !done(s)) s = FLOW.autoPlayFor(s, waitingFor(s)[0]!)
  return s
}

export const debugCommands = {
  // Plays on until a trick is won
  turn: (state: State) => playUntil(state, (s) => s.lastTrick !== null && s.lastTrick.cards[0]!.card.id !== state.lastTrick?.cards[0]!.card.id),
  over: (state: State) => playUntil(state, () => false),
}
