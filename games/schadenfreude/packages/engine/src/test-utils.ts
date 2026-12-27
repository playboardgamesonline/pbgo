import { deadlineOf } from "@pbgo/engine-kit"
import { GAME } from "./game"
import type { State } from "./types"

export { createRng, EngineError, stepOf, waitingPlayers } from "@pbgo/engine-kit"

/** Plays the deadline of the break: the next round is dealt */
export function nextRound(state: State): State {
  const deadline = deadlineOf(GAME, state)
  if (deadline === null) throw new RangeError("No break runs")
  return GAME.apply(state, deadline.action)
}
