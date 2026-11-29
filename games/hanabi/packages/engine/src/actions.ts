import { EngineError, faceOfId, noteEvent } from "@pbgo/engine-kit"
import { CATALOGUE, COLORS, TOP_VALUE } from "./catalogue"
import { type Ctx, canDiscard, close, colorOf, fits, handOf, isOver, open, placeIn, seatIn, valueOf } from "./machine"
import { drawCard, endTurn } from "./turn"
import { type Action, CLIENT_ACTIONS, type HanabiStep, type State } from "./types"

/**
 * What a player does, one function per action. Every one of them checks what it is given before it changes anything and throws an `EngineError` (the
 * codes are `HANABI_ERROR_CODES`): `step` works on a copy, so a refusal leaves the state as it was.
 */

/** The id of the card an action names: a whole number, else the action is malformed. Whether the player holds it is checked by the caller. */
function cardField(raw: unknown): number {
  if (typeof raw !== "number" || !Number.isInteger(raw)) throw new EngineError("INVALID_ACTION", "A card is named by its id")
  return raw
}

/** Takes the card `raw` names out of the hand of `seat`: it must be there (`UNKNOWN_CARD`). Gives its id. */
function takeFromHand(ctx: Ctx, seat: number, raw: unknown): number {
  const card = cardField(raw)
  const hand = handOf(ctx.s, seat)
  const at = placeIn(hand, card)
  if (at < 0) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  hand.splice(at, 1)
  return card
}

/** The id the player names, when it is a card of their hand; nothing is taken. */
function checkHeld(ctx: Ctx, seat: number, raw: unknown): void {
  const card = cardField(raw)
  if (placeIn(handOf(ctx.s, seat), card) < 0) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
}

/**
 * `by` discards a card of their hand (2019 rulebook, p. 4): only while the lid holds fewer than 8 blue tokens. The card goes face up on the discard pile,
 * a blue token comes back into the lid, and the player draws the top card of the draw pile, when there is one.
 */
export function discard(ctx: Ctx, by: string, fields: { card?: unknown }): void {
  const { s } = ctx
  const seat = seatIn(s, by)
  checkHeld(ctx, seat, fields.card)
  if (!canDiscard(s)) throw new EngineError("CLUE_TOKENS_FULL", "The 8 blue tokens are in the lid: you cannot discard")
  const card = takeFromHand(ctx, seat, fields.card)
  s.discard.push(card)
  s.clues += 1
  noteEvent(ctx, { kind: "discard", by, card: faceOfId(s.ids, CATALOGUE, card) })
  drawCard(ctx, seat)
  endTurn(ctx, seat)
}

/**
 * `by` plays a card of their hand (pp. 4–5): it goes on the firework of its colour when it starts it (a 1) or continues it (the value after its highest);
 * any other card goes to the discard pile and a red token into the lid. A 5 completes its firework and a blue token comes back into the lid for free, a
 * bonus lost when the 8 are in it. Then the player draws, as after a discard, unless the game has just ended (p. 6).
 */
export function play(ctx: Ctx, by: string, fields: { card?: unknown }): void {
  const { s } = ctx
  const seat = seatIn(s, by)
  const card = takeFromHand(ctx, seat, fields.card)
  const face = faceOfId(s.ids, CATALOGUE, card)
  if (fits(s, card)) {
    const color = colorOf(s, card)
    s.fireworks[COLORS.indexOf(color)]!.push(card)
    noteEvent(ctx, { kind: "play", by, card: face })
    if (valueOf(s, card) === TOP_VALUE) {
      const bonus = canDiscard(s)
      if (bonus) s.clues += 1
      noteEvent(ctx, { kind: "complete", color, bonus })
    }
  } else {
    s.discard.push(card)
    s.mistakes += 1
    noteEvent(ctx, { kind: "mistake", by, card: face, mistakes: s.mistakes })
  }
  if (!isOver(s)) drawCard(ctx, seat)
  endTurn(ctx, seat)
}

function isActionType(type: string): type is Action["type"] {
  return (CLIENT_ACTIONS as readonly string[]).includes(type)
}

/**
 * Checks, in this order: the game is not over; the action is well formed; the player sits at the table; an action of a turn is the action of the player
 * whose turn it is; then the action's own rules.
 */
export function perform(ctx: Ctx, input: unknown): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  const seat = seatIn(s, by)
  if (seat !== s.turn) throw new EngineError("NOT_YOUR_TURN", "It is not your turn")
  switch (type) {
    case "discard":
      return discard(ctx, by, raw)
    case "play":
      return play(ctx, by, raw)
  }
}

/** Plays one action on `state`. Gives the new state and what happened (the events a log is made of). `state` is never touched. Throws an `EngineError` when the action is refused. */
export function step(state: State, action: Action): HanabiStep {
  const ctx = open(state)
  perform(ctx, action)
  return close(ctx)
}
