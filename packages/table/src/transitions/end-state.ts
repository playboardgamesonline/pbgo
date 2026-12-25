import type { CameraGoal } from "./camera-glide"

/**
 * Where the end of a game stands on a table that stays open from one game to the next (a rematch starts on the same board, nothing is mounted again): `play` counts the ends played here, `winners` is where the camera
 * looks, and `seenOver` says the table opened on a game already over, whose end is shown as it is and not played
 */
export type EndState = {
  /** How many ends this table played: 0 while none plays */
  play: number
  /** The winners' places the camera and the dark look at, null when the camera is on the board's own frame */
  winners: CameraGoal[] | null
  /** The table opened on this game already over: its end does not play */
  seenOver: boolean
}

/** The state of a table that opens on a game, `over` or not */
export function endStart(over: boolean): EndState {
  return { play: 0, winners: null, seenOver: over }
}

/**
 * The next state of the end of a game, or the same object when nothing changes. The end plays once, as a game seen live ends with winners (`play` grows, `winners` is read then) and the board is no longer `busy` with its last move; as soon as the game is no longer over (a rematch, a new
 * game on the same table) everything goes back: the camera to the board's frame, no dark, no rain, and the next end plays again
 */
export function endStep(state: EndState, now: { over: boolean; won: boolean; motion: boolean; busy: boolean; winners: () => CameraGoal[] }): EndState {
  if (!now.over) return state.play === 0 && state.winners === null && !state.seenOver ? state : { play: 0, winners: null, seenOver: false }
  if (state.play > 0 || state.seenOver || !now.won || !now.motion || now.busy) return state
  return { play: 1, winners: now.winners(), seenOver: false }
}
