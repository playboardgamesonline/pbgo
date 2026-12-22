/** A board that stops again sooner than this, in milliseconds, after it was drawn again is not drawn again by itself: whatever stops it would stop it for ever */
export const RESTART_EVERY_MS = 20_000

/** Whether a board that stops at `now` is drawn again by itself, given when it last was (null: never). The next stop too close to it is the player's to answer, with a button */
export const restartsAlone = (last: number | null, now: number) => last === null || now - last > RESTART_EVERY_MS
