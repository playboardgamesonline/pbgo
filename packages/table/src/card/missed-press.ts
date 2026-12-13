/**
 * The last press on a table that chose nothing: the visitor's own cards, a card that cannot be chosen, the empty table. The `Table` notes it (a plane under everything takes the presses that nothing above kept), and every card that can be chosen
 * reads it on its frames to swell its bloom once (`missFlare`): a player who presses beside what can be played is shown what can, without a word on the screen (the Time Bomb of 8 December 2026: the first holder pressed their own wires and the
 * empty table nine times and gave up). One moment for the page, in milliseconds of `performance.now()`.
 */
let last = Number.NEGATIVE_INFINITY

/** A press chose nothing, now (or at `at`) */
export function noteMissedPress(at: number = performance.now()): void {
  last = at
}

/** Seconds since the last press that chose nothing, Infinity when there was none */
export function sinceMissedPress(now: number = performance.now()): number {
  return (now - last) / 1000
}
