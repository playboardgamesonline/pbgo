import { FLOW } from "./flow"
import { isOver, waitingFor } from "./machine"
import type { State } from "./types"

function playUntil(state: State, done: (state: State) => boolean): State {
  let s = state
  while (!isOver(s) && !done(s)) s = FLOW.autoPlayFor(s, waitingFor(s)[0]!)
  return s
}

export const debugCommands = {
  // Every player has given their cards: the first trick
  passed: (state: State) => playUntil(state, (s) => s.phase === "playing"),
  // Plays on until a trick is won
  turn: (state: State) => playUntil(state, (s) => s.lastTrick !== null && s.lastTrick !== state.lastTrick),
  // Plays on to the last trick of the round
  lastTrick: (state: State) => playUntil(state, (s) => s.phase === "playing" && s.players.every((player) => player.hand.length === 1)),
  round: (state: State) => playUntil(state, (s) => s.round > state.round),
  over: (state: State) => playUntil(state, () => false),
}
