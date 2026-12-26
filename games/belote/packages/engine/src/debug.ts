import { FLOW } from "./flow"
import { isOver, waitingFor } from "./machine"
import type { State } from "./types"

function playUntil(state: State, done: (state: State) => boolean): State {
  let s = state
  for (let guard = 0; guard < 5000 && !isOver(s) && !done(s); guard++) s = FLOW.autoPlayFor(s, waitingFor(s)[0]!)
  return s
}

export const debugCommands = {
  // The bidding is over: the first trick
  taken: (state: State) => playUntil(state, (s) => s.phase === "playing"),
  // Plays on until a trick is won
  turn: (state: State) => playUntil(state, (s) => s.lastTrick !== null && s.lastTrick !== state.lastTrick),
  // Plays on to the last trick of the round
  lastTrick: (state: State) => playUntil(state, (s) => s.phase === "playing" && s.tricksPlayed === 7),
  round: (state: State) => playUntil(state, (s) => s.round > state.round),
  over: (state: State) => playUntil(state, () => false),
}
