import { EngineError, type RoundsRule, type StepContext, closeStep, faceOfId, keyOfId, nextSeat, openStep, playerAt, roundsOutcome, sumRounds } from "@pbgo/engine-kit"
import type { CardFace } from "@pbgo/engine-kit"
import { CARDS, CATALOGUE, type CardKey, type CardType } from "./catalogue"
import { DEFAULT_TARGET } from "./options"
import { lineScore } from "./scoring"
import type { FrameOf, State, VengeanceEvent } from "./types"

/**
 * The machinery every rule is written with, taken from Flip 7's `machine.ts`: one step of the game is `open` (a private copy of the state), a few
 * mutations, then `close` (the new state and what happened). Nothing mutates the state that came in, and nothing draws from `Math.random`. The
 * step, the seats and the faces are the kit's (`openStep`, `playerAt`, `faceOfId`…): this file adds only what is the game's.
 *
 * A step opens two streams: `rng` shuffles, `idsRng` gives new ids to the cards shuffled back into the draw pile (Flip 7 opens one).
 */

/** What a step works on. `s` is a copy of the state: mutate it freely, the state that came in is never touched. `events` is what happened so far (`noteEvent`). */
export type Ctx = StepContext<State, VengeanceEvent, "rng" | "idsRng">

/** A step starts here: a copy of the state to mutate, with the streams picked up where the last step left them. */
export const open = (state: State): Ctx => openStep<State, VengeanceEvent, "rng" | "idsRng">(state, ["rng", "idsRng"])

/** A step ends here: the streams are saved back into the state, which comes out with what happened. */
export const close = (ctx: Ctx) => closeStep(ctx)

// --- Cards

/** The face of a card. An id nobody holds is a bug of the engine: no player can name a card the engine does not check first. */
export function keyOf(s: Pick<State, "ids">, id: number): CardKey {
  return keyOfId(s.ids, CATALOGUE, id)
}

/** What a card is, for the rules. */
export function typeOf(s: Pick<State, "ids">, id: number): CardType {
  return CARDS[keyOf(s, id)]
}

/** A card as a view and the log show it: its id and its face. */
export function faceOf(s: Pick<State, "ids">, id: number): CardFace {
  return faceOfId(s.ids, CATALOGUE, id)
}

export function facesOf(s: Pick<State, "ids">, ids: readonly number[]): CardFace[] {
  return ids.map((id) => faceOf(s, id))
}

// --- Players and their lines

/** The cards in front of a seat. */
export function lineOf(s: State, seat: number): number[] {
  const line = s.lines[seat]
  if (line === undefined) throw new RangeError(`There is no seat ${seat}`)
  return line
}

export function lineTypes(s: State, seat: number): CardType[] {
  return lineOf(s, seat).map((id) => typeOf(s, id))
}

export function isActive(s: State, seat: number): boolean {
  return s.status[seat] === "active"
}

/** Whether a seat's line is in play: anybody who has not busted, a player who has stayed included (pp. 9, 11). */
export function isInPlay(s: State, seat: number): boolean {
  return s.status[seat] !== "busted"
}

/**
 * The next active seat clockwise after `from`, `from` itself last: after the Dealer, that is the player on their left first and the Dealer last.
 * `null` when nobody is active.
 */
export const nextActive = (s: State, from: number): number | null => nextSeat(s.seats.length, from, (seat) => !isActive(s, seat))

/** Whether the player of a seat may stay: with a card in front of them (open point 4). */
export function canStay(s: State, seat: number): boolean {
  return lineOf(s, seat).length > 0
}

/**
 * Who may get the card of a `resolve` frame, in seat order: any player who has not busted, the holder and a player who has stayed included
 * (pp. 9, 11). Flip 7's goes to the active players only.
 */
export function targetsOf(s: State, _frame: FrameOf<"resolve">): number[] {
  return s.seats.flatMap((_, seat) => (isInPlay(s, seat) ? [seat] : []))
}

// --- Scores

/** What a seat scores when the round ends now: nothing once busted, else the value of its line. */
export function roundScore(s: State, seat: number): number {
  return s.status[seat] === "busted" ? 0 : lineScore(lineTypes(s, seat))
}

/** The score that ends the game. */
export function targetOf(s: State): number {
  const value = s.options.targetScore
  return typeof value === "number" ? value : DEFAULT_TARGET
}

/** The game ends at the end of the first round that leaves a player at the target, or above: the best total wins, and a tie for it plays on, round after round, until one player is alone at the top (p. 7, open point 19). */
export function rulesOf(s: State): RoundsRule {
  return { target: targetOf(s), wins: "high", tie: "playOn" }
}

/** What each seat has scored in the finished rounds. */
export function totalsOf(s: State): number[] {
  return sumRounds(s.rounds, s.seats.length)
}

export function isOver(s: State): boolean {
  return roundsOutcome(totalsOf(s), rulesOf(s)).over
}

/** How far the game has come, for the HUD: the best total over the target score, from 0 to 100 (the totals go past the target in a tie that plays on). The kit keeps it under 100 until the game is over (`progressOf`). */
export function progress(s: State): number {
  return Math.min(100, (100 * Math.max(...totalsOf(s))) / targetOf(s))
}

/** The winners of a finished game, in seat order; nobody while it goes on. */
export function winnersOf(s: State): string[] {
  const outcome = roundsOutcome(totalsOf(s), rulesOf(s))
  return outcome.over ? outcome.winners.map((seat) => playerAt(s.seats, seat)) : []
}

/**
 * Who the game waits for: the player of the turn, the holder of a card, or between two rounds the next Dealer. Always one player, nobody once
 * the game is over. Public.
 */
export function waitingFor(s: State): string[] {
  const top = s.stack.at(-1)
  if (top === undefined) return isOver(s) ? [] : [playerAt(s.seats, s.dealer)]
  if (top.kind === "turn" || top.kind === "resolve") return [playerAt(s.seats, top.seat)]
  return []
}

/** Gives the engine's own refusal for a step the current state does not allow. */
export function refuse(what: string): EngineError {
  return new EngineError("INVALID_ACTION", `You cannot ${what} now`)
}
