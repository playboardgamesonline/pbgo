import { EngineError, cleanChoice, noteEvent, playerAt, seatOf } from "@pbgo/engine-kit"
import { type Ctx, close, isOver, open, placesOf, rowOf, targetsOf, waitingFor, wireFace } from "./machine"
import { endGame, nextRound } from "./round"
import { type Action, CLIENT_ACTIONS, type State, type TimeBombStep } from "./types"

/**
 * What a player does. The one action checks what it is given before it changes anything and throws an `EngineError` (the codes are `TIME_BOMB_ERROR_CODES`): `step` works on a copy, so a refusal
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

function isActionType(type: string): type is Action["type"] {
  return (CLIENT_ACTIONS as readonly string[]).includes(type)
}

/** Checks, in this order: the game is not over; the action is well formed; the game waits for the player; then the cut's own rules. */
export function perform(ctx: Ctx, input: unknown): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  if (!waitingFor(s).includes(by)) throw new EngineError("NOT_YOUR_TURN", "You do not hold the wire cutters")
  return cut(ctx, by, raw)
}

/** Plays one action on `state`. Gives the new state and what happened (the events a log is made of). `state` is never touched. Throws an `EngineError` when the action is refused. */
export function step(state: State, action: Action): TimeBombStep {
  const ctx = open(state)
  perform(ctx, action)
  return close(ctx)
}
