import { type SentAction, EngineError, cleanChoice, noteEvent, playerAt, seatOf } from "@pbgo/engine-kit"
import { type Ctx, isOver, placesOf, rowOf, targetsOf, wireFace } from "./machine"
import { endGame, nextRound } from "./round"
import type { Action } from "./types"

/**
 * What a player does. The one action checks what it is given before it changes anything and throws an `EngineError` (the codes are `TIMEBOMB_ERROR_CODES`): `step` works on a copy, so a refusal
 * leaves the state as it was.
 */

/**
 * `by`, who holds the wire cutters, cuts a face-down wire of another player (rulebook, pp. 10-11): `fields.target` names the player, `fields.position` the place of the wire in the row in front of them.
 * Any other player who has a face-down wire left can be chosen, the one who has just cut a wire of `by` included; a player's own wires never can. The wire is revealed at once and lies face up in the middle
 * of the table, and the player whose wire it was takes the wire cutters (p. 11): the next cut is theirs. Cutting is one action, and the pick is never taken back (the reading validated for p. 10).
 */
export function cut(ctx: Ctx, by: string, fields: { target?: unknown; position?: unknown }): void {
  const { s } = ctx
  const seat = seatOf(s.seats, by)
  const target = typeof fields.target === "string" ? seatOf(s.seats, fields.target) : -1
  if (target >= 0 && target === seat) throw new EngineError("INVALID_TARGET", "You cannot cut one of your own wires")
  if (!targetsOf(s, seat).includes(target)) throw new EngineError("INVALID_TARGET", "That player has no wire you can cut")
  const position = cleanChoice(fields.position, placesOf(s, target))
  const row = rowOf(s, target)
  const wire = row[position]
  if (wire === null || wire === undefined) throw new RangeError(`The place ${position} holds no wire`)
  row[position] = null
  s.cuts.push({ seat: target, wire })
  noteEvent(ctx, { kind: "cut", by, from: playerAt(s.seats, target), position, wire: wireFace(s, wire) })
  if (isOver(s)) return endGame(ctx)
  // the last cut of a round: the next round is dealt in the same step, and the player whose wire was cut starts it (the reading validated for p. 11)
  if (s.cuts.length % s.seats.length === 0) nextRound(ctx)
}

/** The rules of an action. The flow of the kit (`flow.ts`) has checked that the game is not over, that the action is well formed, and that the game waits for its player. */
export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { playerId: by } = action
  cut(ctx, by, { target: action.target, position: action.position })
}
