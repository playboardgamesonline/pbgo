/**
 * Playing ahead: a player whose turn has not come picks what they will do, and it is played by itself when it comes, if the rules still allow it. It never leaves the player's own screen before: the others see nothing, and the server only knows the move
 * once it is played. Pure: `usePlayAhead` puts it in a board.
 */

/** The time between the turn that comes and the move that plays itself, in seconds: enough to see that it is one's turn, and to press something else. Never none: a move that falls at once tells the table it was ready */
export const PLAY_AHEAD_BEAT = 0.7

/** Where the viewer stands: `ahead`, not their turn yet and they may pick; `turn`, their turn; `closed`, neither (another step, a round that ended, a trick they have already played to) */
export type AheadPhase = "ahead" | "turn" | "closed"

/** What is left of a pick when the table changes: kept while the turn has not come, and on the turn as long as the rules allow it; dropped otherwise */
export function keptAhead<P>(picked: P | null, phase: AheadPhase, allowed: (pick: P) => boolean): P | null {
  if (picked === null || phase === "closed") return null
  return phase === "turn" && !allowed(picked) ? null : picked
}

/** What a press makes of the pick: the same thing pressed again puts it back, another replaces it */
export const pressAhead = <P>(picked: P | null, pressed: P): P | null => (picked === pressed ? null : pressed)
