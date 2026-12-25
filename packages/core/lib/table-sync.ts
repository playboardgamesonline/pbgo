import type { PublicGame } from "./game-types"

/** What a page knows of the table it shows */
export type Shown = Pick<PublicGame, "version" | "log">

const lastLogged = (game: Shown) => game.log.at(-1)?.v ?? -1

/** Whether an answer is behind the table shown, because another one overtook it on the way: an older version, or the same one from before its move was logged */
export function isBehind(shown: Shown | null, next: Shown): boolean {
  if (!shown) return false
  return next.version < shown.version || (next.version === shown.version && lastLogged(next) < lastLogged(shown))
}

/**
 * Whether the ping of a table that has moved to `version` tells this page something it does not have. A newer version, of course; and the version it shows when the log it was sent stops before it: the server writes the move, then what the move said
 * (`game_log`), then pings, so a page that reads the table between the two has the cards of a move without the lines that play it. Read on the ping, it plays at once instead of at the next poll.
 */
export function pingMatters(shown: Shown | null, version: number): boolean {
  if (!shown || version > shown.version) return true
  return version === shown.version && lastLogged(shown) < version
}

/**
 * Whether a table that was read again says the same as the one shown, so that the board is not drawn again for nothing: every board polls, and most polls bring what is there already. A table with a clock running never does: its time left is
 * counted from when it was read (`deadlineInMs`, `readyInMs`).
 */
export function sameTable(shown: PublicGame | null, next: PublicGame): boolean {
  if (!shown || shown.version !== next.version) return false
  if (next.deadlineInMs !== null || next.readyInMs !== null || shown.deadlineInMs !== null || shown.readyInMs !== null) return false
  return JSON.stringify(shown) === JSON.stringify(next)
}
