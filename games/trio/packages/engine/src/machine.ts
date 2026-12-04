import { EngineError, type StepContext, cardOf, closeStep, openStep, playerAt, seatOf } from "@pbgo/engine-kit"
import { CATALOGUE, type CardNumber, COPIES, TRIOS_TO_WIN } from "./catalogue"
import { goalOf } from "./goals"
import { modeOf } from "./options"
import type { Face, Goal, Shown, State, TrioEvent } from "./types"

/**
 * The machinery every rule is written with: one step of the game is `open` (a private copy of the state), a few mutations, then `close` (the new state and
 * what happened). Nothing mutates the state that came in, and nothing draws from `Math.random`. The step and the seats are the kit's (`openStep`,
 * `playerAt`…): this file adds only what is Trio's.
 */

/** What a step works on. `s` is a copy of the state: mutate it freely, the state that came in is never touched. `rng` guesses for an absent player; `events` is what happened so far (`noteEvent`). */
export type Ctx = StepContext<State, TrioEvent>

/** A step starts here: a copy of the state to mutate, with the stream picked up where the last step left it. */
export const open = (state: State): Ctx => openStep<State, TrioEvent>(state)

/** A step ends here: the stream is saved back into the state, which comes out with what happened. */
export const close = (ctx: Ctx) => closeStep(ctx)

// --- Cards

/** The number of a card. An id nobody holds is a bug of the engine: a player names a place or a hand, never a card. */
export function numberOf(s: Pick<State, "ids">, id: number): CardNumber {
  const index = cardOf(s.ids, id)
  if (index < 0) throw new RangeError(`No card holds the id ${id}`)
  return CATALOGUE[index]!
}

/** A card as a view shows it: its id and its number. */
export function faceOf(s: Pick<State, "ids">, id: number): Face {
  return { id, number: numberOf(s, id) }
}

/** The order of a hand: by number, then by id, so that a card that goes back finds its place again (p. 4). */
function byNumber(s: Pick<State, "ids">): (a: number, b: number) => number {
  return (a, b) => numberOf(s, a) - numberOf(s, b) || a - b
}

/** A hand sorted, lowest first (p. 2). */
export function sortHand(s: Pick<State, "ids">, hand: readonly number[]): number[] {
  return [...hand].sort(byNumber(s))
}

/** Puts a card back into a hand, in its place: the hand stays sorted. */
export function insertInHand(s: Pick<State, "ids">, hand: number[], id: number): void {
  const order = byNumber(s)
  const at = hand.findIndex((other) => order(id, other) < 0)
  hand.splice(at < 0 ? hand.length : at, 0, id)
}

// --- Players and their hands

/** The seat of a player of the table. A player who is not at it is a player's mistake (`UNKNOWN_PLAYER`). */
export function seatIn(s: State, playerId: string): number {
  const seat = seatOf(s.seats, playerId)
  if (seat < 0) throw new EngineError("UNKNOWN_PLAYER", "You are not at this table")
  return seat
}

/** The hand of a seat, lowest first. */
export function handOf(s: State, seat: number): number[] {
  const hand = s.hands[seat]
  if (hand === undefined) throw new RangeError(`There is no seat ${seat}`)
  return hand
}

/** The card at an end of a hand, or `undefined` for an empty hand. A hand of one card has it at both ends. */
export function endOf(hand: readonly number[], end: "lowest" | "highest"): number | undefined {
  return end === "lowest" ? hand[0] : hand.at(-1)
}

// --- The cards on show

/** The numbers of the cards on show, in the order revealed. */
export function shownNumbers(s: State): CardNumber[] {
  return s.shown.map((shown) => numberOf(s, shown.card))
}

/**
 * Whether the cards on show are those of a turn that has ended on two different numbers (reading 6): a turn in progress never holds two different numbers, its
 * last card ending it at once (p. 4). They wait on the table for the next player's first reveal, which puts them back first.
 */
export function failed(s: State): boolean {
  const numbers = shownNumbers(s)
  return numbers.some((number) => number !== numbers[0])
}

/** Puts a card on show back where it came from: face down in its place of the middle, or into its owner's hand, in its place (p. 4). */
function putBackCard(s: State, shown: Shown): void {
  if ("place" in shown) s.middle[shown.place] = shown.card
  else insertInHand(s, handOf(s, shown.seat), shown.card)
}

/** The cards of a turn that failed go back where they came from (p. 4), the last revealed first. Nothing happens when no turn has failed. */
export function putBack(s: State): void {
  if (!failed(s)) return
  for (const shown of [...s.shown].reverse()) putBackCard(s, shown)
  s.shown = []
}

/** A copy of the table as the next card revealed finds it: the cards of a turn that failed back in their places. The state is not touched. */
export function afterPutBack(s: State): State {
  if (!failed(s)) return s
  const table: State = { ...s, hands: s.hands.map((hand) => [...hand]), middle: [...s.middle], shown: [...s.shown] }
  putBack(table)
  return table
}

// --- Trios and the end

/** The trios a seat has won, in the order won, three ids each. */
export function triosOf(s: State, seat: number): number[][] {
  const won = s.won[seat] ?? []
  return Array.from({ length: Math.floor(won.length / COPIES) }, (_, i) => won.slice(i * COPIES, (i + 1) * COPIES))
}

/** The numbers of the trios a seat has won, in the order won. */
export function trioNumbers(s: State, seat: number): CardNumber[] {
  return triosOf(s, seat).map((trio) => numberOf(s, trio[0]!))
}

/** The goal a seat has reached, or `null` (p. 5). */
export function goalReached(s: State, seat: number): Goal | null {
  return goalOf(trioNumbers(s, seat), modeOf(s.options))
}

/** The seat that has won, or `null` while the game goes on. The goal is checked as each trio is taken and the game ends with it, so one seat at most reaches it. */
export function winnerOf(s: State): number | null {
  const seat = s.seats.findIndex((_, i) => goalReached(s, i) !== null)
  return seat < 0 ? null : seat
}

export function isOver(s: State): boolean {
  return winnerOf(s) !== null
}

/** Who the game waits for: the player of the turn, always one, and nobody once the game is over. Public. */
export function waitingFor(s: State): string[] {
  return isOver(s) ? [] : [playerAt(s.seats, s.turn)]
}

/**
 * How far the game has come, for the HUD: the leader's advance toward a win. Simple: their trios over the three that win. Spicy: half the way once a player
 * holds a trio, since the next trio connected to it wins. A 7 trio ends a game earlier, and the kit gives 100 once it is over (`progressOf`).
 */
export function progress(s: State): number {
  const most = Math.max(0, ...s.seats.map((_, seat) => triosOf(s, seat).length))
  if (modeOf(s.options) === "spicy") return most > 0 ? 50 : 0
  return Math.min(100, (100 * most) / TRIOS_TO_WIN)
}
