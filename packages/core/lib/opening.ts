/**
 * The opening of a table: the one transition between the platform's start screen and the board (`BoardEntry`). The words of the screen go first, the black opens onto the table while the camera makes its entrance and the deal
 * begins, and the game's logo, which was at the middle of the screen, stays a moment longer and fades last, a little larger, so that the screen seems to open around it. Nothing is written over the table after it: the start of a game has
 * no band (`UNDRAWN_ANNOUNCEMENTS`). Pure numbers, in seconds, read by the screen and its tests.
 */
export const OPENING = {
  /** The title, the bar, the rows and the button leave */
  words: { delay: 0, duration: 0.25 },
  /** The black of the screen opens onto the table */
  veil: { delay: 0.35, duration: 1.2 },
  /** The game's logo holds, then fades as it grows to `scale` */
  mark: { delay: 0.6, duration: 1, scale: 1.08 },
} as const

/** Seconds from the press that lifts the screen to the moment nothing of it is left */
export function openingLength(o: typeof OPENING = OPENING): number {
  return Math.max(o.words.delay + o.words.duration, o.veil.delay + o.veil.duration, o.mark.delay + o.mark.duration)
}
