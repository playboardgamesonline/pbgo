/**
 * Taking a move back, in a normal game: the player who has just moved has a few seconds to undo it, while nobody has moved since. The engine says which moves can be (`GameDefinition.takeBack`: never one that showed a hidden card), the server keeps the
 * state from before the move (`server/take-back.ts`), and every board has the button without a line of its own (`components/game/take-back.tsx`). Pure: the times and the rule that the server, the made-up tables of the preview and the screen share.
 */

/** How long a player has to take their move back, in milliseconds: long enough to see the card land and say "oh no", short enough that the others don't wait for it */
export const TAKE_BACK_MS = 6000

/** What the server grants on top, for the press that left in time and arrives late */
export const TAKE_BACK_GRACE_MS = 1500

/** How long the table says that a move was taken back, in milliseconds */
export const TAKEN_BACK_NOTICE_MS = 4000

/** The last move of a table that could be taken back: whose it is, the version of the table that it made (or that taking it back made), when, and whether it was taken back */
export type TakeBackRecord = { player: string; version: number; at: number; taken: boolean }

/**
 * What a viewer of the table is told: `open`, their own last move can still be taken back, for `inMs` more (a duration, not a date: a clock that is off does not matter), which nobody else is told; `taken`, `playerId` has just taken theirs back,
 * which everybody is told for as long.
 */
export type PublicTakeBack = { playerId: string; state: "open" | "taken"; inMs: number }

/** What `viewer` is told of the last move, on a table that is at `version`: nothing once somebody has moved since, or once the time has passed */
export function publicTakeBack(record: TakeBackRecord | null, version: number, viewer: string | null, now: number): PublicTakeBack | null {
  if (!record || record.version !== version) return null
  // The clock of the database is not the server's: a move made "in the future" has just been made
  const age = Math.max(0, now - record.at)
  const inMs = (record.taken ? TAKEN_BACK_NOTICE_MS : TAKE_BACK_MS) - age
  if (inMs <= 0 || (!record.taken && record.player !== viewer)) return null
  return { playerId: record.player, state: record.taken ? "taken" : "open", inMs }
}

/** Whether `player` may take back the last move of a table that is at `version`, as the server judges the press: with the grace */
export function mayTakeBack(record: TakeBackRecord | null, version: number, player: string, now: number): boolean {
  return !!record && !record.taken && record.version === version && record.player === player && now - record.at <= TAKE_BACK_MS + TAKE_BACK_GRACE_MS
}
