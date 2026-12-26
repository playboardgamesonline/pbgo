import { FLOW } from "./flow"
import { isOver, waitingFor } from "./machine"
import type { State } from "./types"

function playUntil(state: State, done: (state: State) => boolean): State {
  let s = state
  for (let guard = 0; guard < 5000 && !isOver(s) && !done(s); guard++) s = FLOW.autoPlayFor(s, waitingFor(s)[0]!)
  return s
}

export const debugCommands = {
  // The dice of the turn are rolled
  rolled: (state: State) => playUntil(state, (s) => s.rolls > 0),
  // Plays on until the turn goes to the next player
  turn: (state: State) => playUntil(state, (s) => s.activePlayer !== state.activePlayer || s.round !== state.round),
  round: (state: State) => playUntil(state, (s) => s.round > state.round),
  // The last round of the game
  lastRound: (state: State) => playUntil(state, (s) => s.round === 13),
  over: (state: State) => playUntil(state, () => false),
}
