import { EngineError, cleanChoice, cleanNumber, faceOfId, noteEvent, seatOf } from "@pbgo/engine-kit"
import { CATALOGUE, COLORS, type Color, TOP_VALUE, VALUES, type Value } from "./catalogue"
import { type Ctx, canClue, canDiscard, close, colorOf, fits, handOf, isOver, noted, open, placeIn, seatIn, valueOf } from "./machine"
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
 * What a piece of information tells, from the fields of the action: one colour or one value, never both and never none (`INVALID_ACTION`), and one of the
 * game's (`INVALID_CHOICE`). A field that is not sent is not given; one that is sent empty is given wrong.
 */
function toldOf(fields: { color?: unknown; value?: unknown }): { color: Color } | { value: Value } {
  const hasColor = fields.color !== undefined
  const hasValue = fields.value !== undefined
  if (hasColor === hasValue) throw new EngineError("INVALID_ACTION", "Tell one colour or one value, never both")
  return hasColor ? { color: cleanChoice(fields.color, COLORS) } : { value: cleanChoice(fields.value, VALUES) }
}

/**
 * `by` gives information to a teammate (2019 rulebook, p. 3): a blue token leaves the lid, and with none in it the action is refused. The teammate is any
 * other player; the information is one colour or one value, and it points at every card of that hand that has it, all at once. It may point at none
 * ("Tu n'as pas de cartes blanches"): the token is spent all the same. Being complete, it also tells the other cards of the hand that they are not of that
 * colour or value: both go into the notes of the cards, in view of every player (the reading validated for p. 3).
 */
export function clue(ctx: Ctx, by: string, fields: { target?: unknown; color?: unknown; value?: unknown }): void {
  const { s } = ctx
  const seat = seatIn(s, by)
  const { target } = fields
  if (typeof target !== "string") throw new EngineError("INVALID_ACTION", "Information is given to a player, named by their id")
  const to = seatOf(s.seats, target)
  if (to < 0 || to === seat) throw new EngineError("INVALID_TARGET", "Information is given to another player of the table")
  const told = toldOf(fields)
  if (!canClue(s)) throw new EngineError("NO_CLUE_TOKEN", "No blue token is in the lid: you cannot give information")
  s.clues -= 1
  const cards: number[] = []
  for (const card of handOf(s, to)) {
    if ("color" in told) {
      if (colorOf(s, card.id) === told.color) {
        card.color = told.color
        cards.push(card.id)
      } else card.notColors = noted(card.notColors, told.color, COLORS)
    } else if (valueOf(s, card.id) === told.value) {
      card.value = told.value
      cards.push(card.id)
    } else card.notValues = noted(card.notValues, told.value, VALUES)
  }
  noteEvent(ctx, { kind: "clue", by, to: target, ...told, cards })
  endTurn(ctx, seat)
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

/**
 * `seat` moves a card of their own hand to the place `position` of the row, counted from its left end from 0, the other cards keeping their order (p. 7: a
 * player rearranges their hand to remember where the cards they were told about are). At any moment of a game that runs, on their turn or not: it is no
 * action of a turn, costs nothing and ends no turn, and every player sees the row as it is now (the reading validated for the order of a hand). The notes and
 * the shift of the card go with it. It says nothing in the log: the view shows the row.
 */
export function move(ctx: Ctx, seat: number, fields: { card?: unknown; position?: unknown }): void {
  const card = cardField(fields.card)
  const hand = handOf(ctx.s, seat)
  const at = placeIn(hand, card)
  if (at < 0) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  if (fields.position === undefined) throw new EngineError("INVALID_ACTION", "A card is moved to a place of the row")
  const position = cleanNumber(fields.position, { min: 0, max: hand.length - 1 })
  const [held] = hand.splice(at, 1)
  hand.splice(position, 0, held!)
}

/**
 * `seat` shifts a card of their own hand slightly out of line, or puts it back in line (p. 7: "légèrement décalées", to remember something about it), at any
 * moment of a game that runs, as `move` does. It says nothing in the log either.
 */
export function shift(ctx: Ctx, seat: number, fields: { card?: unknown; shifted?: unknown }): void {
  const card = cardField(fields.card)
  const held = handOf(ctx.s, seat).find((each) => each.id === card)
  if (held === undefined) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  if (typeof fields.shifted !== "boolean") throw new EngineError("INVALID_ACTION", "A card is shifted (true) or put back in line (false)")
  held.shifted = fields.shifted
}

function isActionType(type: string): type is Action["type"] {
  return (CLIENT_ACTIONS as readonly string[]).includes(type)
}

/**
 * Checks, in this order: the game is not over; the action is well formed; the player sits at the table; an action of a turn is the action of the player
 * whose turn it is (a `move` or a `shift` is anybody's, at any moment); then the action's own rules.
 */
export function perform(ctx: Ctx, input: unknown): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  const seat = seatIn(s, by)
  if (type === "move") return move(ctx, seat, raw)
  if (type === "shift") return shift(ctx, seat, raw)
  if (seat !== s.turn) throw new EngineError("NOT_YOUR_TURN", "It is not your turn")
  switch (type) {
    case "clue":
      return clue(ctx, by, raw)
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
