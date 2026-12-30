import type { Deadline, PlayerAction } from "./contract"
import { isSystemAction, SYSTEM_PLAYER, systemAction } from "./deadline"
import { startTimer, type Timer } from "./timer"

/**
 * The break between two rounds. Nobody deals: the action that ends a round starts the clock of the break (`startBreak`), the game waits for nobody while it runs, and `nextDeadline` gives its end with the system action that
 * starts the next round (`breakDeadline`), which the platform plays. So the next round never depends on a tab being open, and nobody is played for or marked as away while the table reads what the round gave.
 *
 * A break is as long as the count the board plays (the game's own, `countSeconds`) and the time to read it (`ROUND_BREAK_SECONDS`, the same in every game, but for one whose board shows the next round by itself and says its own, `readSeconds`). The board shows the second part with a ring (`BreakRing` of core).
 */

/** How long the players have to read what a round gave, in seconds, in every game that does not say its own */
export const ROUND_BREAK_SECONDS = 6

/** The type of the system action that starts the next round at the end of a break: no entry of `clientActions` */
export const NEXT_ROUND = "nextRound"

/** The part of a state that keeps the clock of the break between two rounds */
export type BreakTimerHolder = { break?: Timer }

/** The action of the clock that starts the next round */
export type NextRoundAction = { type: typeof NEXT_ROUND; playerId: typeof SYSTEM_PLAYER; at: number }

/**
 * The clock of a break that starts at `at`: the count of the round (`countSeconds`, what the board takes to show what the round gave, 0 for a game that shows it at once) then the time to read it. Null when the time is not known (an action
 * played with no `at`, as a test may): the game then keeps its way of going on without a clock.
 */
export function startBreak(at: number | undefined, countSeconds = 0, readSeconds = ROUND_BREAK_SECONDS): Timer | null {
  if (at === undefined) return null
  if (!Number.isFinite(countSeconds) || countSeconds < 0) throw new RangeError(`The count of a round lasts a finite number of seconds, none or more, got ${String(countSeconds)}`)
  if (!Number.isFinite(readSeconds) || readSeconds < 0) throw new RangeError(`The time to read a round is a finite number of seconds, none or more, got ${String(readSeconds)}`)
  return startTimer(at, countSeconds + readSeconds)
}

/** The deadline of a break: its end, and the action that starts the next round then. Null when no break runs */
export function breakDeadline(timer: Timer | null | undefined): Deadline<NextRoundAction> | null {
  return timer ? { at: timer.endsAt, action: systemAction(NEXT_ROUND, timer.endsAt) } : null
}

/** Whether an action is the clock's that starts the next round: its type, and the clock as its player, so that a player who sends that type is not let through */
export function isNextRound(action: Pick<PlayerAction, "playerId" | "type">): action is NextRoundAction {
  return action.type === NEXT_ROUND && isSystemAction(action)
}
