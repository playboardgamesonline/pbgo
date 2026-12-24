import { EngineError, cleanChoice, cleanNumber, noteEvent, playerAt, reissueId, seatOf } from "@pbgo/engine-kit"
import { BONUS_TILES, type BonusTile, CLUE_COLORS, COLORS, type Color, VALUES, type Value } from "./catalogue"
import {
  type Ctx,
  canClue,
  canDiscard,
  close,
  colorOf,
  completes,
  faceOf,
  fireworkOf,
  fits,
  handOf,
  isOver,
  noted,
  open,
  placeIn,
  seatIn,
  valueOf,
} from "./machine"
import { playsAvalanche, playsFlamboyants } from "./options"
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
  return hasColor ? { color: cleanChoice(fields.color, CLUE_COLORS) } : { value: cleanChoice(fields.value, VALUES) }
}

/** The seat of the teammate a piece of information is given to: any other player of the table (p. 3). */
function teammateOf(ctx: Ctx, seat: number, target: unknown): number {
  if (typeof target !== "string") throw new EngineError("INVALID_ACTION", "Information is given to a player, named by their id")
  const to = seatOf(ctx.s.seats, target)
  if (to < 0 || to === seat) throw new EngineError("INVALID_TARGET", "Information is given to another player of the table")
  return to
}

/**
 * The information `told` reaches every card of the hand of `to` (p. 3), and goes into their notes. A multicolor card answers to every colour named (Avalanche
 * of Colors, Grands Feux, p. 9): a card pointed out for two different colours is noted multicolor, and a card that a colour does not point out is neither that
 * colour nor multicolor. A black card answers to no colour (Black Powder, p. 10). Gives the ids pointed at.
 */
function inform(ctx: Ctx, to: number, told: { color: Color } | { value: Value }): number[] {
  const { s } = ctx
  const avalanche = playsAvalanche(s.options)
  const cards: number[] = []
  for (const card of handOf(s, to)) {
    if ("color" in told) {
      const color = colorOf(s, card.id)
      if (color === told.color || color === "multi") {
        card.color = card.color === null || card.color === told.color ? told.color : "multi"
        cards.push(card.id)
      } else {
        card.notColors = noted(card.notColors, told.color, COLORS)
        if (avalanche) card.notColors = noted(card.notColors, "multi", COLORS)
      }
    } else if (valueOf(s, card.id) === told.value) {
      card.value = told.value
      cards.push(card.id)
    } else card.notValues = noted(card.notValues, told.value, VALUES)
  }
  return cards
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
  const to = teammateOf(ctx, seat, fields.target)
  const told = toldOf(fields)
  if (!canClue(s)) throw new EngineError("NO_CLUE_TOKEN", "No blue token is in the lid: you cannot give information")
  s.clues -= 1
  const cards = inform(ctx, to, told)
  noteEvent(ctx, { kind: "clue", by, to: playerAt(s.seats, to), ...told, cards })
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
  noteEvent(ctx, { kind: "discard", by, card: { id: card, type: faceOf(s, card) } })
  drawCard(ctx, seat)
  endTurn(ctx, seat)
}

/**
 * Lays `card` on the firework of its colour, which it fits. A card that completes it (a 5, the black 1) brings a blue token back for free, lost when the 8
 * are in the lid (p. 5); at a table that plays 5 Flamboyants it turns a bonus tile instead (Grands Feux, p. 11), unless the game is won with it. Gives
 * whether a tile now waits for the player's choice.
 */
function layCard(ctx: Ctx, by: string, card: number): boolean {
  const { s } = ctx
  const color = colorOf(s, card)
  fireworkOf(s, color).push(card)
  if (!completes(s, card)) return false
  const tiles = s.tiles ?? []
  if (!playsFlamboyants(s.options) || tiles.length === 0 || isOver(s)) {
    // no tile left to turn (the reading taken): the blue token of the base game
    const bonus = canDiscard(s)
    if (bonus) s.clues += 1
    noteEvent(ctx, { kind: "complete", color, bonus })
    return false
  }
  noteEvent(ctx, { kind: "complete", color, bonus: false })
  return turnTile(ctx, by)
}

/** The cards of the discard pile that fit their firework now: what the tile `secondChance` may take. */
function replayable(ctx: Ctx): number[] {
  return ctx.s.discard.filter((id) => fits(ctx.s, id))
}

/**
 * `by` turns the top bonus tile (Grands Feux, p. 11) and applies it: a blue token (`extraClue`), a red token out of the lid and a blue token (`repair`), or a
 * choice they make next (`bonus`): information about a colour or a value for free, a card of the discard pile shuffled into the draw pile (with the draw pile
 * empty, laid on its firework instead) or laid on its firework. A tile with nothing to take is lost. Gives whether a choice waits.
 */
function turnTile(ctx: Ctx, by: string): boolean {
  const { s } = ctx
  const index = s.tiles!.shift()!
  s.spentTiles = [...(s.spentTiles ?? []), index]
  let tile: BonusTile = BONUS_TILES[index]!
  if (tile === "recycle" && s.deck.length === 0) tile = "secondChance"
  if (tile === "extraClue" || tile === "repair") {
    const repaired = tile === "repair" && s.mistakes > 0
    if (repaired) s.mistakes -= 1
    const clue = canDiscard(s)
    if (clue) s.clues += 1
    noteEvent(ctx, { kind: "tile", by, tile: BONUS_TILES[index]!, clue, repaired, lost: false })
    return false
  }
  const lost = (tile === "recycle" && s.discard.length === 0) || (tile === "secondChance" && replayable(ctx).length === 0)
  noteEvent(ctx, { kind: "tile", by, tile: BONUS_TILES[index]!, clue: false, repaired: false, lost })
  if (lost) return false
  s.bonus = BONUS_TILES.indexOf(tile)
  return true
}

/** The tile the player of the turn still applies, `null` when none waits. */
export function pendingTile(s: State): BonusTile | null {
  const index = s.bonus ?? null
  return index === null ? null : (BONUS_TILES[index] ?? null)
}

/** The cards of the discard pile the waiting tile may take: every card for `recycle`, the cards that fit for `secondChance`, none for information. */
export function bonusChoices(ctx: Ctx): number[] {
  const tile = pendingTile(ctx.s)
  if (tile === "recycle") return [...ctx.s.discard]
  if (tile === "secondChance") return replayable(ctx)
  return []
}

/** What ends a turn whose card went on a firework or to the discard pile: the draw, unless the game has just ended (p. 6), then the turn passes. */
function finishTurn(ctx: Ctx, seat: number): void {
  if (!isOver(ctx.s)) drawCard(ctx, seat)
  endTurn(ctx, seat)
}

/**
 * `by` plays a card of their hand (pp. 4–5): it goes on the firework of its colour when it starts it (a 1, the black 5) or continues it; any other card goes to
 * the discard pile and a red token into the lid. A card that completes a firework brings a blue token back, or turns a bonus tile (`layCard`). Then the player
 * draws, as after a discard, unless the game has just ended (p. 6) or a tile waits for their choice: they draw once it is applied (Grands Feux, p. 11).
 */
export function play(ctx: Ctx, by: string, fields: { card?: unknown }): void {
  const { s } = ctx
  const seat = seatIn(s, by)
  const card = takeFromHand(ctx, seat, fields.card)
  const face = faceOf(s, card)
  if (fits(s, card)) {
    noteEvent(ctx, { kind: "play", by, card: { id: card, type: face } })
    if (layCard(ctx, by, card)) return
  } else {
    s.discard.push(card)
    s.mistakes += 1
    noteEvent(ctx, { kind: "mistake", by, card: { id: card, type: face }, mistakes: s.mistakes })
  }
  finishTurn(ctx, seat)
}

/**
 * `by` applies the bonus tile they turned (Grands Feux, p. 11), which then ends their turn: information about a colour (`colorClue`) or a value
 * (`numberClue`) given to the player of their choice for free, another player since nobody sees their own hand; a card of the discard pile (`card`) shuffled
 * into the draw pile (`recycle`) or laid on its firework (`secondChance`, which may complete it and turn a new tile).
 */
export function bonus(ctx: Ctx, by: string, fields: { target?: unknown; color?: unknown; value?: unknown; card?: unknown }): void {
  const { s } = ctx
  const seat = seatIn(s, by)
  const tile = pendingTile(s)
  if (tile === null) throw new EngineError("INVALID_ACTION", "No bonus tile waits to be applied")
  if (tile === "colorClue" || tile === "numberClue") {
    const to = teammateOf(ctx, seat, fields.target)
    const told = tile === "colorClue" ? { color: cleanChoice(fields.color, CLUE_COLORS) } : { value: cleanChoice(fields.value, VALUES) }
    s.bonus = null
    const cards = inform(ctx, to, told)
    noteEvent(ctx, { kind: "clue", by, to: playerAt(s.seats, to), ...told, cards, free: true })
    return finishTurn(ctx, seat)
  }
  const card = cardField(fields.card)
  if (!bonusChoices(ctx).includes(card)) throw new EngineError("INVALID_CHOICE", "That card of the discard pile cannot be taken")
  s.discard.splice(s.discard.indexOf(card), 1)
  s.bonus = null
  const face = faceOf(s, card)
  if (tile === "recycle") {
    // the card goes back into hiding under a new id: the old one was seen, and would name it in the hand of whoever draws it
    const { ids, fresh } = reissueId(s.ids, card, ctx.rng)
    s.ids = ids
    s.deck.splice(Math.floor(ctx.rng() * (s.deck.length + 1)), 0, fresh)
    noteEvent(ctx, { kind: "recycle", by, card: { id: card, type: face } })
    return finishTurn(ctx, seat)
  }
  noteEvent(ctx, { kind: "replay", by, card: { id: card, type: face } })
  if (layCard(ctx, by, card)) return
  finishTurn(ctx, seat)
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
  if (type === "bonus") return bonus(ctx, by, raw)
  if (pendingTile(s) !== null) throw new EngineError("INVALID_ACTION", "Apply the bonus tile first")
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
