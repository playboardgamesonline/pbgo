/**
 * The moment at the end of a game, on the table (`@pbgo/table`'s end of game: the camera goes to the winners and it rains on them): the table says when it starts and how long it lasts, and the end screen (`GameOver`) waits for it to be over
 * before it comes. A table that did not play it (a game already over when the page opened) says nothing, and the end screen comes at once
 */
let endsAt = 0

/** The table starts the moment of the end of the game, for `seconds` */
export function startEndMoment(seconds: number, now: number = Date.now()): void {
  endsAt = now + Math.max(0, seconds) * 1000
}

/** Milliseconds left of the moment of the end of the game: 0 when none is playing */
export function endMomentLeft(now: number = Date.now()): number {
  return Math.max(0, endsAt - now)
}
