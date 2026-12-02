import { autoPlayFor } from "./autoplay"
import { isOver, waitingFor } from "./machine"
import type { State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only, and the situations of the board's sandbox (`/trio/preview/play?scenario=<name>`). `turn` and `over`
 * play for the player the game waits for, as an absent player would be played for.
 */

/** Guards against a loop that does not end: a table of absent players ends in a few hundred turns at the most. */
const GAME_STEPS = 2_000

/** The game goes one turn further: the player it waits for is played for, their whole turn. */
function playOne(state: State): State {
  const [first] = waitingFor(state)
  return first === undefined ? state : autoPlayFor(state, first)
}

function finishGame(state: State): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s); i++) s = playOne(s)
  return s
}

export const debugCommands: Record<string, (state: State) => State> = {
  /** The player of the turn is played for: their whole turn. */
  turn: playOne,
  /** The game is played to its end. */
  over: finishGame,
}
