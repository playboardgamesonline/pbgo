import { EngineError, type StepContext, cardOf, closeStep, keyOfId, openStep, playerAt, reissueIds } from "@pbgo/engine-kit"
import { CATALOGUE, type CardKey, activeValue } from "./catalogue"
import { targetOf } from "./options"
import type { DnupEvent, Face, Place, State } from "./types"

/**
 * The machinery every rule is written with: one step of the game is `open` (a private copy of the state), a few mutations, then `close` (the new state and
 * what happened); what happened is noted with `noteEvent` of the kit. Nothing mutates the state that came in, and nothing draws from `Math.random`.
 */

/**
 * What a step works on: the kit's context for this game. `s` is a copy of the state: mutate it freely, the state that came in is never touched. `rng` is the
 * stream of the shuffles and of the ways up of a deal, `idsRng` the one of the ids of the cards (a side stream: drawing from it never moves `rng`).
 */
export type Ctx = StepContext<State, DnupEvent, "rng" | "idsRng">

/** A step starts here: a copy of the state to mutate, with the two streams picked up where the last step left them. */
export const open = (state: State): Ctx => openStep<State, DnupEvent, "rng" | "idsRng">(state, ["rng", "idsRng"])

/** A step ends here: the two streams are saved back into the state, which comes out with what happened. */
export const close = closeStep

// --- Cards

/** What the card that holds `id` is: its key. An id nobody holds is a bug of the engine: a player's id is checked against their hand first. */
export function keyOf(s: Pick<State, "ids">, id: number): CardKey {
  return keyOfId(s.ids, CATALOGUE, id)
}

/** Whether the card that holds `id` is held with its bottom number active. */
export function isTurned(s: Pick<State, "ids" | "turned">, id: number): boolean {
  return s.turned[cardOf(s.ids, id)] === true
}

/** The value of the card that holds `id`: its active value, the number at the top as it is held (p. 1). */
export function valueOf(s: Pick<State, "ids" | "turned">, id: number): number {
  return activeValue(keyOf(s, id), isTurned(s, id))
}

/** The face of the card that holds `id`, for a viewer who may see it: its id, its key, its way up and its value. */
export function faceOf(s: Pick<State, "ids" | "turned">, id: number): Face {
  const type = keyOf(s, id)
  const turned = isTurned(s, id)
  return { id, type, turned, value: activeValue(type, turned) }
}

export function facesOf(s: Pick<State, "ids" | "turned">, ids: readonly number[]): Face[] {
  return ids.map((id) => faceOf(s, id))
}

/** Turns the card that holds `id` half a turn: its two numbers swap (pp. 1–2). */
export function rotateCard(s: State, id: number): void {
  const card = cardOf(s.ids, id)
  if (card < 0) throw new RangeError(`No card holds the id ${id}`)
  s.turned[card] = !s.turned[card]
}

// --- Players, hands and sets

/** The hand of a seat: the array of the state, to mutate in a step. */
export function handOf(s: State, seat: number): number[] {
  const hand = s.hands[seat]
  if (hand === undefined) throw new RangeError(`There is no seat ${seat}`)
  return hand
}

/** How many areas each player has: two at two players (Play Areas 1 and 2, p. 2), one at three to five. */
export function areasOf(s: Pick<State, "seats">): number {
  return s.seats.length === 2 ? 2 : 1
}

/** The set at a place: the array of the state, to mutate in a step; `[]` where none lies. */
export function setAt(s: State, place: Place): number[] {
  const set = s.areas[place.seat]?.[place.area]
  if (set === undefined) throw new RangeError(`There is no area ${place.area} in front of seat ${place.seat}`)
  return set
}

/** The value of a set: the active value of its cards, which all share it (p. 1). */
export function setValue(s: State, set: readonly number[]): number {
  const [first] = set
  if (first === undefined) throw new RangeError("An empty area holds no set")
  return valueOf(s, first)
}

/** Every place where a set lies, seat after seat in seat order and area after area. */
export function placesWithSets(s: State): Place[] {
  return s.areas.flatMap((areas, seat) => areas.flatMap((set, area) => (set.length > 0 ? [{ seat, area }] : [])))
}

export const samePlace = (a: Place, b: Place) => a.seat === b.seat && a.area === b.area

/**
 * The set of `size` cards on the table, other than the one at `except`: the one a set of that size meets (pp. 1–2). The table never holds two sets of one
 * size, so there is one at most. `null` when none lies.
 */
export function rivalOf(s: State, size: number, except?: Place): Place | null {
  return placesWithSets(s).find((place) => setAt(s, place).length === size && (except === undefined || !samePlace(place, except))) ?? null
}

/**
 * The golden rule (p. 1): cards that go from the table into the hand of `seat` are rotated half a turn as they go in. They were seen and go back into
 * hiding, so they hold new ids that nobody has seen (`reissueIds`), which only their owner reads. Gives the new ids, in the order of `ids`.
 */
export function intoHand(ctx: Ctx, seat: number, ids: readonly number[]): number[] {
  const { s } = ctx
  for (const id of ids) rotateCard(s, id)
  const { ids: table, fresh } = reissueIds(s.ids, ids, ctx.idsRng)
  s.ids = table
  handOf(s, seat).push(...fresh)
  return fresh
}

// --- The round and the end

/** The finishers that end a round: the second player to play their last cards at three to five players, the first at two (p. 2). */
export function finishersPerRound(s: Pick<State, "seats">): number {
  return s.seats.length === 2 ? 1 : 2
}

/** Whether the round is over: all its finishers have played their last cards. */
export function isRoundOver(s: State): boolean {
  return s.finishers.length >= finishersPerRound(s)
}

/** Whether a seat has played the last cards from its hand this round. */
export function hasFinished(s: State, seat: number): boolean {
  return s.finishers.includes(seat)
}

/** What wins the game at this table: 4 letter tokens, or 2 rounds at two players (p. 2). */
export function targetOfState(s: Pick<State, "seats">): number {
  return targetOf(s.seats.length)
}

/** The game ends as soon as a player holds 4 letter tokens, or has won 2 rounds at two players (p. 2): in the middle of a round if need be. */
export function isOver(s: State): boolean {
  const target = targetOfState(s)
  return s.won.some((won) => won >= target)
}

/** The winners of a finished game, in seat order: the one player who reached what wins (the tokens and the rounds come one player at a time). Nobody while it goes on. */
export function winnersOf(s: State): string[] {
  const target = targetOfState(s)
  return s.seats.filter((_, seat) => (s.won[seat] ?? 0) >= target)
}

/** How far the game has come, for the HUD: the best player's tokens, or rounds won, over what wins, from 0 to 100. */
export function progress(s: State): number {
  return Math.min(100, (100 * Math.max(...s.won)) / targetOfState(s))
}

/** The winner of the round that is over, who deals the next one (the reading taken with the plan, 8): the first player who played their last cards. */
export function dealerOf(s: State): number {
  const [first] = s.finishers
  if (first === undefined) throw new RangeError("A round that is over has a winner")
  return first
}

/**
 * Who the game waits for. Public: the player of the turn; between two rounds the winner of the round, who deals; nobody once the game is over. Always one
 * player at a time.
 */
export function waitingFor(s: State): string[] {
  if (isOver(s)) return []
  // the break between two rounds is ended by its clock; a round that ended with no clock is dealt by its winner
  if (isRoundOver(s)) return s.break ? [] : [playerAt(s.seats, dealerOf(s))]
  return [playerAt(s.seats, s.turn.seat)]
}

/** The engine's refusal of an action that the moment does not take: a turn's action between two rounds, a deal while a round goes on. */
export function refuse(what: string): EngineError {
  return new EngineError("INVALID_PHASE", `You cannot ${what} now`)
}
