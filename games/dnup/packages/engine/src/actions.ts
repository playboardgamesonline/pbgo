import { EngineError, type PlayerAction, isNextRound, startBreak, noteEvent, playerAt, removeFrom, seatOf } from "@pbgo/engine-kit"
import { type Ctx, areasOf, close, dealerOf, faceOf, facesOf, handOf, intoHand, isOver, isRoundOver, open, refuse, rotateCard, setAt, setValue, valueOf, waitingFor } from "./machine"
import { standing } from "./moves"
import { beat, endTurn, startRound } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type DnupStep, type Place, type State } from "./types"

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

/** One card id, as an action names the card it adds; anything else is a malformed action. */
function cardId(raw: unknown): number {
  if (typeof raw !== "number" || !Number.isInteger(raw)) throw new EngineError("INVALID_ACTION", "A card is named by its id")
  return raw
}

/** The place an action aims at, as it names it: the id of a player and an area, 0 when left out. A field of the wrong type is a malformed action. */
function aimedAt(s: State, fields: { target?: unknown; area?: unknown }): { seat: number; area: number } {
  const { target, area = 0 } = fields
  if (typeof target !== "string") throw new EngineError("INVALID_ACTION", "A set is aimed at by the id of the player it lies in front of")
  if (typeof area !== "number" || !Number.isInteger(area)) throw new EngineError("INVALID_ACTION", "An area is a whole number")
  return { seat: seatOf(s.seats, target), area }
}

/**
 * The set of an opponent at `aim`, checked (p. 2: B and C reach a set in front of an opponent, at two players never the player's own): a player of the table
 * other than `seat`, one of their areas, and a set lying there. Anything else is `INVALID_TARGET`.
 */
function opponentSet(s: State, seat: number, aim: { seat: number; area: number }): Place {
  if (aim.seat < 0 || aim.seat === seat || aim.area < 0 || aim.area >= areasOf(s) || setAt(s, aim).length === 0) throw new EngineError("INVALID_TARGET", "No set of an opponent lies there")
  return aim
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

/**
 * B, add 1 card (p. 2): `by` adds the card `fields.card` of their hand to the set in front of an opponent that `fields.target` and `fields.area` name. Its active
 * value must be the set's, and when the grown set has the size of another set on the table, its value must be strictly higher: that set then leaves the table
 * (at two players it may be the player's own). The card belongs to that set from then on.
 */
export function add(ctx: Ctx, by: string, fields: { card?: unknown; target?: unknown; area?: unknown }): void {
  const { s } = ctx
  if (isRoundOver(s)) throw refuse("add a card")
  const card = cardId(fields.card)
  const aim = aimedAt(s, fields)
  const seat = s.turn.seat
  fromHand(ctx, seat, [card])
  const place = opponentSet(s, seat, aim)
  const set = setAt(s, place)
  const value = setValue(s, set)
  if (valueOf(s, card) !== value) throw new EngineError("VALUE_MISMATCH", "The value of the card played must match the value of the set to which it is added")
  const stands = standing(s, set.length + 1, value, place)
  if (!stands) throw new EngineError("ADD_TOO_LOW", "The set you add to must have a higher value than the other set of its new size")
  removeFrom(handOf(s, seat), card)
  set.push(card)
  noteEvent(ctx, { kind: "add", by, target: playerAt(s.seats, place.seat), area: place.area, card: faceOf(s, card) })
  if (stands.beats !== null) beat(ctx, stands.beats)
  endTurn(ctx)
}

/**
 * C, take a set (p. 2): `by` takes the set in front of an opponent that `fields.target` and `fields.area` name into their hand, each card rotated as it goes in
 * (the golden rule, p. 1), under new ids that only they read. The set of a player out of cards can be taken too, until it is discarded (the reading validated).
 */
export function take(ctx: Ctx, by: string, fields: { target?: unknown; area?: unknown }): void {
  const { s } = ctx
  if (isRoundOver(s)) throw refuse("take a set")
  const aim = aimedAt(s, fields)
  const seat = s.turn.seat
  const place = opponentSet(s, seat, aim)
  const set = [...setAt(s, place)]
  const cards = facesOf(s, set)
  s.areas[place.seat]![place.area] = []
  const fresh = intoHand(ctx, seat, set)
  const target = playerAt(s.seats, place.seat)
  noteEvent(ctx, { kind: "take", by, target, area: place.area, cards, fresh }, { to: [by], masked: { kind: "take", by, target, area: place.area, cards } })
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
  if (!isRoundOver(s) || s.break || playerAt(s.seats, dealerOf(s)) !== by) throw refuse("deal")
  startRound(ctx)
}

/** The break is over: the clock deals the next round. */
function nextRound(ctx: Ctx): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (!isRoundOver(s)) throw refuse("deal")
  startRound(ctx)
}

/**
 * A step that ended a round at the time `at` starts the clock of the break: the count the board plays, then the time to read it (`startBreak`). Nothing when the game is over, when the time is not known, and for a break that runs already.
 */
export function rest(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  if (!isRoundOver(s) || s.break || isOver(s)) return
  const timer = startBreak(at, COUNT_SECONDS)
  if (timer) s.break = timer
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
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  if (!waitingFor(s).includes(by)) throw new EngineError("NOT_YOUR_TURN", "It is not your move")
  switch (type) {
    case "play":
      return play(ctx, by, raw)
    case "add":
      return add(ctx, by, raw)
    case "take":
      return take(ctx, by, raw)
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
  // What a client sends is not checked yet: `perform` refuses what is not an action
  const sent = action as PlayerAction | null
  if (typeof sent === "object" && sent !== null && isNextRound(sent)) nextRound(ctx)
  else perform(ctx, action)
  rest(ctx, typeof sent === "object" && sent !== null ? sent.at : undefined)
  return close(ctx)
}

/** Every action of a turn may be taken back while the round goes on: all the cards are dealt, and those that change hands lay face up. */
export function takeBack(_before: State, action: Action, after: State): boolean {
  return action.type !== "deal" && action.type !== "nextRound" && !isRoundOver(after)
}
