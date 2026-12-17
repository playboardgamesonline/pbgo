import { EngineError, type StepContext, closeStep, faceOfId, keyOfId, openStep, playerAt, roundsOutcome, sumRounds } from "@pbgo/engine-kit"
import { CARDS, CATALOGUE, COLORS, type CardKey, type ColorKey } from "./catalogue"
import { TARGET_SCORE } from "./options"
import { END_RULE } from "./scoring"
import { readingOrder } from "./sets"
import type { Face, OdinEvent, State } from "./types"

/**
 * The machinery every rule is written with: one step of the game is `open` (a private copy of the state, the kit's `openStep` given this game's types), a few
 * mutations, then `close` (the kit's `closeStep`: the new state and what happened); what happened is noted with `noteEvent`. Nothing mutates the state that came in,
 * and nothing draws from `Math.random`.
 */

/** What a step works on. `s` is a copy of the state: mutate it freely, the state that came in is never touched. `rng` is the stream of the game. */
export type Ctx = StepContext<State, OdinEvent>

/** A step starts here: a copy of the state to mutate, with the stream picked up where the last step left it. */
export const open = (state: State): Ctx => openStep<State, OdinEvent>(state)

/** A step ends here: the stream is saved back into the state, which comes out with what happened. */
export const close = closeStep

// --- Cards

/** The key of the card that holds `id`: what it is. */
export function keyOf(s: Pick<State, "ids">, id: number): CardKey {
  return keyOfId(s.ids, CATALOGUE, id)
}

/** The keys of the cards that hold `ids`, in that order. */
export function keysOf(s: Pick<State, "ids">, ids: readonly number[]): CardKey[] {
  return ids.map((id) => keyOf(s, id))
}

/** The faces of the cards that hold `ids`, in that order, as a view shows them. */
export function facesOf(s: Pick<State, "ids">, ids: readonly number[]): Face[] {
  return ids.map((id) => faceOfId(s.ids, CATALOGUE, id))
}

/** The ids in the order the value of their set reads: the highest number first, the colours in their order for one number. A new array. */
export function inReadingOrder(s: Pick<State, "ids">, ids: readonly number[]): number[] {
  const order = readingOrder(keysOf(s, ids))
  return order.map((key) => ids.find((id) => keyOf(s, id) === key)!)
}

/** Every card in play, in the order of the catalogue: those in a hand, in the middle, in the discard or set aside. At two players the colours out are in none, and so are the cards of the expansions the table did not choose. */
export function cardsInPlay(s: State): number[] {
  const placed = new Set([...s.hands.flat(), ...s.middle, ...s.discard, ...s.aside])
  return s.ids.filter((id) => placed.has(id))
}

/** The colours out of the game: those none of whose cards is in play. Two at two players, none at a larger table (the 2 player variant, p. 1). The cards of the expansions have no colour and count for none. */
export function colorsOut(s: State): ColorKey[] {
  const present = new Set(cardsInPlay(s).map((id) => CARDS[keyOf(s, id)].color))
  return COLORS.filter((color) => !present.has(color))
}

// --- Players and what they hold

/** The hand of a seat: the array of the state, to mutate in a step. */
export function handOf(s: State, seat: number): number[] {
  const hand = s.hands[seat]
  if (hand === undefined) throw new RangeError(`There is no seat ${seat}`)
  return hand
}

/** The seat on the left of `seat`, who plays after them (clockwise, p. 1). */
export function leftOf(s: Pick<State, "seats">, seat: number): number {
  return (seat + 1) % s.seats.length
}

// --- Where the game stands

/**
 * Where the game stands, read from the state: `over` once a total reaches 15 at the end of a deal (a deal ends the moment a player has no card left, p. 1, and the
 * next one is dealt in the same move); `lead` when the middle is empty (a round starts); else `follow`, a play on the set in the middle.
 */
export type Phase = "lead" | "follow" | "between" | "over"

export function phaseOf(s: State): Phase {
  if (isOver(s)) return "over"
  if (enderOf(s) !== null) return "between"
  return s.middle.length === 0 ? "lead" : "follow"
}

/** The seat that emptied its hand and ended the deal, or `null` while the deal goes on. */
export function enderOf(s: State): number | null {
  const seat = s.hands.findIndex((hand) => hand.length === 0)
  return seat < 0 ? null : seat
}

/**
 * Who placed the set in the middle, or `null` when the middle is empty. In a deal it is the player before the ones who passed since (`turn - passes - 1` round the
 * table: the passes come one after the other from their left); between two deals, the player who ended the deal with it.
 */
export function placerOf(s: State): number | null {
  if (s.middle.length === 0) return null
  const ender = enderOf(s)
  if (ender !== null) return ender
  const n = s.seats.length
  return (((s.turn - s.passes - 1) % n) + n) % n
}

/** The seats that passed since the set in the middle was placed, in the order they passed: the ones on the placer's left. None between two deals. */
export function passedSeats(s: State): number[] {
  const placer = placerOf(s)
  if (placer === null || enderOf(s) !== null) return []
  return Array.from({ length: s.passes }, (_, i) => (placer + 1 + i) % s.seats.length)
}

/** The number of the deal going on, or of the last one between two deals. */
export function dealNumber(s: State): number {
  return enderOf(s) === null ? s.scores.length + 1 : s.scores.length
}

// --- Points and the end

/** The points of each seat from the finished deals. Never stored. */
export function totalsOf(s: State): number[] {
  return sumRounds(s.scores, s.seats.length)
}

/** The game ends after the deal that leaves a total at 15 or more (p. 1). */
export function isOver(s: State): boolean {
  return roundsOutcome(totalsOf(s), END_RULE).over
}

/** The winners of a finished game, in seat order: the fewest points, a tie sharing the win (p. 1). Nobody while it goes on. */
export function winnersOf(s: State): string[] {
  const outcome = roundsOutcome(totalsOf(s), END_RULE)
  return outcome.over ? outcome.winners.map((seat) => playerAt(s.seats, seat)) : []
}

/** How far the game has come, for the HUD: the highest total over the 15 points that end it, from 0 to 100. */
export function progress(s: State): number {
  return Math.min(100, (100 * Math.max(0, ...totalsOf(s))) / TARGET_SCORE)
}

/**
 * Who the game waits for. Public: the player of the turn; nobody in the break between two deals, which its clock ends, and nobody once the game is over. One
 * player at a time: nothing is played at the same time (p. 1).
 */
export function waitingFor(s: State): string[] {
  if (isOver(s) || enderOf(s) !== null) return []
  return [playerAt(s.seats, s.turn)]
}

/** The engine's own refusal of an action that the current moment does not take. */
export function refuse(what: string): EngineError {
  return new EngineError("INVALID_PHASE", `You cannot ${what} now`)
}
