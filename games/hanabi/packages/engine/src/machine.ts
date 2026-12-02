import { EngineError, type StepContext, closeStep, keyOfId, openStep, playerAt, seatOf } from "@pbgo/engine-kit"
import { CATALOGUE, CLUE_TOKENS, COLORS, type Color, type Face, MISTAKES_TO_LOSE, TOP_VALUE, VALUES, type Value, partsOf } from "./catalogue"
import type { Ending, HanabiEvent, HeldCard, State } from "./types"

/**
 * The machinery every rule is written with: one step of the game is `open` (a private copy of the state), a few mutations, then `close` (the new state
 * and what happened). Nothing mutates the state that came in, and nothing draws from `Math.random`. The step, the seats and the faces are the kit's
 * (`openStep`, `playerAt`, `keyOfId`…): this file adds only what is Hanabi's.
 */

/** What a step works on. `s` is a copy of the state: mutate it freely, the state that came in is never touched. `rng` shuffles; `events` is what happened so far (`noteEvent`). */
export type Ctx = StepContext<State, HanabiEvent>

/** A step starts here: a copy of the state to mutate, with the stream picked up where the last step left it. */
export const open = (state: State): Ctx => openStep<State, HanabiEvent>(state)

/** A step ends here: the stream is saved back into the state, which comes out with what happened. */
export const close = (ctx: Ctx) => closeStep(ctx)

// --- Cards

/** The face of a card. An id nobody holds is a bug of the engine: a player's card is checked against their hand first. */
export function faceOf(s: Pick<State, "ids">, id: number): Face {
  return keyOfId(s.ids, CATALOGUE, id)
}

export function colorOf(s: Pick<State, "ids">, id: number): Color {
  return partsOf(faceOf(s, id)).color
}

export function valueOf(s: Pick<State, "ids">, id: number): Value {
  return partsOf(faceOf(s, id)).value
}

/** A card that comes into a hand: nothing is known of it yet, and it lies in line (pp. 2, 4). */
export function newHeld(id: number): HeldCard {
  return { id, color: null, value: null, notColors: [], notValues: [], shifted: false }
}

/** Whether a piece of information pointed a card out, for its colour or for its value. */
export function isTouched(card: HeldCard): boolean {
  return card.color !== null || card.value !== null
}

/** The colours a card can still be, from what the information told of it, in the order of `COLORS`: its own is always among them, the notes being true. */
export function colorsLeft(card: HeldCard): Color[] {
  return card.color !== null ? [card.color] : COLORS.filter((color) => !card.notColors.includes(color))
}

/** The values a card can still be, from what the information told of it, lowest first. */
export function valuesLeft(card: HeldCard): Value[] {
  return card.value !== null ? [card.value] : VALUES.filter((value) => !card.notValues.includes(value))
}

/** `item` added to a list of the notes, which keeps the order of `order` and holds each once. */
export function noted<T>(list: readonly T[], item: T, order: readonly T[]): T[] {
  return order.filter((each) => each === item || list.includes(each))
}

// --- Players and their hands

/** The row of a seat's hand, from its left end. */
export function handOf(s: State, seat: number): HeldCard[] {
  const hand = s.hands[seat]
  if (hand === undefined) throw new RangeError(`There is no seat ${seat}`)
  return hand
}

/** Where a card lies in a hand, `-1` when it is not there. */
export function placeIn(hand: readonly HeldCard[], id: number): number {
  return hand.findIndex((card) => card.id === id)
}

/** The seat of a player of the table. A player who is not at it is a player's mistake (`UNKNOWN_PLAYER`). */
export function seatIn(s: State, playerId: string): number {
  const seat = seatOf(s.seats, playerId)
  if (seat < 0) throw new EngineError("UNKNOWN_PLAYER", "You are not at this table")
  return seat
}

/** Every player but `playerId`, in seat order: who may read a card that `playerId` holds. */
export function othersThan(s: State, playerId: string): string[] {
  return s.seats.filter((id) => id !== playerId)
}

// --- Fireworks and tokens

/** The height of the firework of a colour: its count of cards, the value of its highest (p. 5). */
export function heightOf(s: State, color: Color): number {
  return s.fireworks[COLORS.indexOf(color)]?.length ?? 0
}

/** The heights of the five fireworks, in the order of `COLORS`. */
export function heights(s: State): number[] {
  return COLORS.map((color) => heightOf(s, color))
}

/** Whether a card starts or continues the firework of its colour: a 1 when the colour has none, else the value after its highest (p. 5). */
export function fits(s: State, id: number): boolean {
  return valueOf(s, id) === heightOf(s, colorOf(s, id)) + 1
}

/** Whether the five fireworks are complete. */
export function allComplete(s: State): boolean {
  return heights(s).every((height) => height === TOP_VALUE)
}

/** Whether a card may be discarded: only while the lid holds fewer than the 8 blue tokens (p. 4). */
export function canDiscard(s: State): boolean {
  return s.clues < CLUE_TOKENS
}

/** Whether information may be given: only while a blue token is in the lid (p. 3). */
export function canClue(s: State): boolean {
  return s.clues > 0
}

/** Whether what the information told of a card proves that it fits its firework now: every face it can still be is the next card of its firework (p. 5). */
export function provenPlayable(s: State, card: HeldCard): boolean {
  return colorsLeft(card).every((color) => valuesLeft(card).every((value) => value === heightOf(s, color) + 1))
}

// --- The end

/**
 * How the game ended, or `null` while it goes on (p. 6): the third red token ends it at once, and it is lost; the fifth complete firework ends it at
 * once, in the last round too (the reading validated for p. 6); the last round played to its end ends it.
 */
export function endingOf(s: State): Ending | null {
  if (s.mistakes >= MISTAKES_TO_LOSE) return "mistakes"
  if (allComplete(s)) return "fireworks"
  if (s.turnsLeft === 0) return "lastRound"
  return null
}

export function isOver(s: State): boolean {
  return endingOf(s) !== null
}

/** The sum of the highest card of each firework (p. 6). */
export function fireworksTotal(s: State): number {
  return heights(s).reduce((sum, height) => sum + height, 0)
}

/** The table's score: the sum of the fireworks, and 0 for a game lost to the third red token (the reading validated for p. 6). */
export function scoreOf(s: State): number {
  return endingOf(s) === "mistakes" ? 0 : fireworksTotal(s)
}

/** The cards of a hand: 5 at 2 or 3 players, 4 at 4 or 5 (p. 2). */
export function handSize(players: number): number {
  return players <= 3 ? 5 : 4
}

/** The cards the draw pile holds once the hands are dealt: 40, 35, 34 or 30 at 2 to 5 players (p. 2). */
export function deckAtDeal(players: number): number {
  return CATALOGUE.length - players * handSize(players)
}

/**
 * How far the game has come, for the HUD: the share of the draw pile drawn since the deal, the turns of the last round counted as cards. 0 at the deal and
 * 100 once the last round is played; a third red token or a fifth firework ends a game earlier, and the kit gives 100 once it is over (`progressOf`).
 */
export function progress(s: State): number {
  const players = s.seats.length
  const drawn = deckAtDeal(players) - s.deck.length
  const played = s.turnsLeft === null ? 0 : players - s.turnsLeft
  const span = deckAtDeal(players) + players
  return Math.min(100, Math.max(0, (100 * (drawn + played)) / span))
}

/** Who the game waits for: the player of the turn, always one, and nobody once the game is over. Public. */
export function waitingFor(s: State): string[] {
  return isOver(s) ? [] : [playerAt(s.seats, s.turn)]
}
