import { autoPlayFor } from "./flow"
import { isOver, waitingFor } from "./machine"
import type { State } from "./types"

/** The debug panel (`GAME.debug`), for development only. `turn` plays the turn that is going on, and `over` plays the game to the end, as an absent player would be. */

/** Guards against a loop that does not end; a game is a hundred cards at the most. */
const GAME_STEPS = 400

/** The turn that is going on is played out. */
function finishTurn(state: State): State {
  const [active] = waitingFor(state)
  return active === undefined ? state : autoPlayFor(state, active)
}

function finishGame(state: State): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s); i++) s = finishTurn(s)
  return s
}

export const debugCommands: Record<string, (state: State) => State> = {
  turn: finishTurn,
  over: finishGame,
}
