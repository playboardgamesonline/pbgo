import { EngineError, noteEvent, playerAt, removeFrom } from "@pbgo/engine-kit"
import { type Ctx, close, dealerOf, facesOf, handOf, isRoundOver, open, refuse, rotateCard, setAt, valueOf, waitingFor } from "./machine"
import { standing } from "./moves"
import { beat, endTurn, startRound } from "./round"
import { type Action, CLIENT_ACTIONS, type DnupStep, type State } from "./types"

/**
 * What a player does, one function per action. Every one of them checks what it is given before it changes anything and throws an `EngineError` (the codes
 * are `DNUP_ERROR_CODES`): `step` works on a copy, so a refusal leaves the state as it was.
 */

/** A list of different card ids, as an action names the cards of a set; anything else is a malformed action. */
function cardIds(raw: unknown): number[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.some((id) => typeof id !== "number" || !Number.isInteger(id))) throw new EngineError("INVALID_ACTION", "A set is named by the ids of its cards")
  if (new Set(raw).size !== raw.length) throw new EngineError("INVALID_ACTION", "A card is named twice")
  return raw as number[]
}

/** The cards of the hand of `seat` that `ids` names, checked: each one is there. */
function fromHand(ctx: Ctx, seat: number, ids: readonly number[]): void {
  const hand = handOf(ctx.s, seat)
  for (const id of ids) if (!hand.includes(id)) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
}

/**
 * A, play a set (p. 1): `by` puts the cards `fields.cards` of their hand in front of them, in the area of the turn (at two players, the reading validated
 * for where a set goes). They must share one active value (a set, p. 1), and when another set of the same size lies on the table, the new one must have a
 * strictly higher value: that set then leaves the table (pp. 1–2). Not every card of the value needs to be played.
 */
export function play(ctx: Ctx, by: string, fields: { cards?: unknown }): void {
  const { s } = ctx
  if (isRoundOver(s)) throw refuse("play a set")
  const ids = cardIds(fields.cards)
  const seat = s.turn.seat
  fromHand(ctx, seat, ids)
  const value = valueOf(s, ids[0]!)
  if (ids.some((id) => valueOf(s, id) !== value)) throw new EngineError("MIXED_VALUES", "A set consists of one or more cards of the same active value")
  const place = { seat, area: s.turn.area }
  const stands = standing(s, ids.length, value, place)
  if (!stands) throw new EngineError("SET_TOO_LOW", "A set of the same size is on the table: your set must have a higher value")
  const hand = handOf(s, seat)
  for (const id of ids) removeFrom(hand, id)
  setAt(s, place).push(...ids)
  noteEvent(ctx, { kind: "play", by, area: place.area, cards: facesOf(s, ids) })
  if (stands.beats !== null) beat(ctx, stands.beats)
  endTurn(ctx)
}

/** D, rotate the hand (p. 2): every card of the hand of `by` turns half a turn, its active and inactive values swapped. */
export function rotate(ctx: Ctx, by: string): void {
  const { s } = ctx
  if (isRoundOver(s)) throw refuse("rotate your hand")
  for (const id of handOf(s, s.turn.seat)) rotateCard(s, id)
  noteEvent(ctx, { kind: "rotate", by })
  endTurn(ctx)
}

/** Between two rounds, the winner of the round deals the next one (the reading taken with the plan, 8). */
export function dealRound(ctx: Ctx, by: string): void {
  const { s } = ctx
  if (!isRoundOver(s) || playerAt(s.seats, dealerOf(s)) !== by) throw refuse("deal")
  startRound(ctx)
}

function isActionType(type: string): type is Action["type"] {
  return (CLIENT_ACTIONS as readonly string[]).includes(type)
}

/**
 * Checks, in this order: the game is not over; the action is well formed; the game waits for the player; the moment takes the action; then the action's own
 * rules.
 */
export function perform(ctx: Ctx, input: unknown): void {
  const { s } = ctx
  if (waitingFor(s).length === 0) throw new EngineError("GAME_OVER", "The game is over")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  if (!waitingFor(s).includes(by)) throw new EngineError("NOT_YOUR_TURN", "It is not your move")
  switch (type) {
    case "play":
      return play(ctx, by, raw)
    case "rotate":
      return rotate(ctx, by)
    case "deal":
      return dealRound(ctx, by)
  }
}

/**
 * Plays one action on `state`. Gives the new state and what happened (the events a log is made of). `state` is never touched. Throws an `EngineError` when
 * the action is refused.
 */
export function step(state: State, action: Action): DnupStep {
  const ctx = open(state)
  perform(ctx, action)
  return close(ctx)
}
