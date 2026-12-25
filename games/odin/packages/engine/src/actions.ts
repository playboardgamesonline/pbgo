import { type SentAction, EngineError, cleanChoice, noteEvent, removeFrom, refusal } from "@pbgo/engine-kit"
import { clearRound, endDeal } from "./deal"
import { type Ctx, facesOf, handOf, inReadingOrder, keyOf, keysOf, leftOf, phaseOf } from "./machine"
import { playRefusal, setValue } from "./sets"
import type { Action, State } from "./types"

/**
 * What a player does, one function per action. Every one of them checks what it is given before it changes anything and throws an `EngineError` (the codes are
 * `ODIN_ERROR_CODES`): `step` works on a copy, so a refusal leaves the state as it was.
 */

/** The cards an action names: a list of different card ids, at least one. Anything else is malformed. */
function cardsOf(raw: unknown): number[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.some((id) => typeof id !== "number" || !Number.isInteger(id))) throw new EngineError("INVALID_ACTION", "The cards are a list of card ids")
  if (new Set(raw).size !== raw.length) throw new EngineError("INVALID_ACTION", "A card is named twice")
  return raw as number[]
}

/**
 * The card of the set in the middle that the player takes back (p. 1): the only one when the set has one card, the one they name when it has several, and none on a
 * lead or when the play empties their hand. A pick named when nothing is taken, or that is not a card of the set, is refused.
 */
function pickOf(middle: readonly number[], raw: unknown, emptied: boolean): number | null {
  const named = raw !== undefined && raw !== null
  if (middle.length === 0 || emptied) {
    if (named) throw new EngineError("INVALID_CHOICE", "Nothing is taken back")
    return null
  }
  if (!named && middle.length === 1) return middle[0]!
  return cleanChoice(raw, middle)
}

/**
 * `by` plays the cards `fields.cards` of their hand (p. 1). On a lead (the middle is empty) one card, or the whole hand when it is all of one number or one colour;
 * on the set in the middle, as many cards or one more, of one number or one colour, worth more. The cards lie in the middle, the highest number first. After a play on
 * a set, the player takes back one of its cards and the rest is discarded; a play that empties the hand takes nothing back and ends the deal.
 */
export function play(ctx: Ctx, by: string, fields: { cards?: unknown; pick?: unknown }): void {
  const { s } = ctx
  const phase = phaseOf(s)
  if (phase !== "lead" && phase !== "follow") throw refusal("play")
  const seat = s.turn
  const cards = cardsOf(fields.cards)
  const hand = handOf(s, seat)
  if (cards.some((id) => !hand.includes(id))) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  switch (playRefusal(keysOf(s, hand), keysOf(s, cards), keysOf(s, s.middle))) {
    case "LEAD_ONE_CARD":
      throw new EngineError("LEAD_ONE_CARD", "A round starts with one card, or with your whole hand when it is all of one number or all of one colour")
    case "WRONG_COUNT":
      throw new EngineError("WRONG_COUNT", "Play as many cards as the set in the middle, or one more")
    case "NOT_A_SET":
      throw new EngineError("NOT_A_SET", "Several cards must all be of one number or all of one colour")
    case "TOO_LOW":
      throw new EngineError("TOO_LOW", "Your cards must be worth more than the set in the middle")
    case null:
      break
  }
  const beaten = s.middle
  const emptied = cards.length === hand.length
  const picked = pickOf(beaten, fields.pick, emptied)

  for (const id of cards) removeFrom(hand, id)
  s.middle = inReadingOrder(s, cards)
  s.passes = 0
  const value = setValue(keysOf(s, s.middle))
  if (beaten.length === 0) noteEvent(ctx, { kind: "lead", by, cards: facesOf(s, s.middle), value })
  else {
    if (picked !== null) hand.push(picked)
    s.discard.push(...beaten.filter((id) => id !== picked))
    noteEvent(ctx, { kind: "play", by, cards: facesOf(s, s.middle), value, over: setValue(keysOf(s, beaten)), picked: picked === null ? null : keyOf(s, picked) })
  }
  if (hand.length === 0) endDeal(ctx, seat)
  else s.turn = leftOf(s, seat)
}

/**
 * `by` passes (p. 1): they play nothing, for this turn only. The player who starts a round cannot pass. When all the players but one have passed in a row, the round
 * is over.
 */
export function pass(ctx: Ctx, by: string): void {
  const { s } = ctx
  const phase = phaseOf(s)
  if (phase === "lead") throw new EngineError("CANNOT_PASS", "You start the round: play a card")
  if (phase !== "follow") throw refusal("pass")
  s.passes += 1
  s.turn = leftOf(s, s.turn)
  noteEvent(ctx, { kind: "pass", by })
  if (s.passes === s.seats.length - 1) clearRound(ctx)
}

/** The rules of an action. The flow of the kit (`flow.ts`) has checked that the game is not over, that the action is well formed, and that the game waits for its player. */
export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { playerId: by, type } = action
  switch (type) {
    case "play":
      return play(ctx, by, { cards: action.cards, pick: action.pick })
    case "pass":
      return pass(ctx, by)
  }
}

/** A play or a pass may be taken back while the deal goes on: the hands were dealt before it, and the card picked from the middle was face up. */
export function takeBack(before: State, action: Action, after: State): boolean {
  return (action.type === "play" || action.type === "pass") && phaseOf(after) !== "between" && after.scores.length === before.scores.length
}
