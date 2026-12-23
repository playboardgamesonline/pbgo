import { EngineError, type RoundsRule, type StepContext, closeStep, faceOfId, keyOfId, nextSeat, openStep, playerAt, roundsOutcome, sumRounds } from "@pbgo/engine-kit"
import type { CardFace } from "@pbgo/engine-kit"
import { CARDS, CATALOGUE, type CardKey, type CardType, isSpecial } from "./catalogue"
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

/** The seat whose line holds `id`, or -1 when it is in no line. */
export function seatOfCard(s: State, id: number): number {
  return s.lines.findIndex((line) => line.includes(id))
}

/** Why the player of a seat may not stay: nothing in front of them (open point 4), or The Zero in their line (p. 8); `null` when they may. */
export function stayRefusal(s: State, seat: number): "CANNOT_STAY" | "MUST_HIT" | null {
  if (lineOf(s, seat).length === 0) return "CANNOT_STAY"
  if (lineTypes(s, seat).some((card) => isSpecial(card, "zero"))) return "MUST_HIT"
  return null
}

export function canStay(s: State, seat: number): boolean {
  return stayRefusal(s, seat) === null
}

// --- What a card can reach

/** The seats whose lines are in play, in seat order. */
const seatsInPlay = (s: State): number[] => s.seats.flatMap((_, seat) => (isInPlay(s, seat) ? [seat] : []))

/** The cards a player who steals may take: those of the lines of the other players who have not busted, in seat order then line order (p. 10, open point 12). */
export function stealable(s: State, seat: number): number[] {
  return seatsInPlay(s).flatMap((other) => (other === seat ? [] : lineOf(s, other)))
}

/** The cards a Discard may send to the discard pile: those of the lines of the players who have not busted, the holder's included (p. 10). */
export function discardable(s: State): number[] {
  return seatsInPlay(s).flatMap((seat) => lineOf(s, seat))
}

/**
 * The cards a Swap may exchange, any two of two different lines of players who have not busted (p. 10), and how many such pairs there are:
 * nothing when fewer than two of those lines hold a card.
 */
export function swappable(s: State): { cards: number[]; pairs: number } {
  const sizes = seatsInPlay(s).map((seat) => lineOf(s, seat).length)
  const total = sizes.reduce((sum, size) => sum + size, 0)
  const pairs = (total * total - sizes.reduce((sum, size) => sum + size * size, 0)) / 2
  return pairs > 0 ? { cards: discardable(s), pairs } : { cards: [], pairs: 0 }
}

/**
 * Who may get the card of a `resolve` frame, in seat order: any player who has not busted, the holder and a player who has stayed included
 * (pp. 9, 11; Flip 7's goes to the active players only). A Steal goes to a player who can take a card from another line (open point 10).
 */
export function targetsOf(s: State, frame: FrameOf<"resolve">): number[] {
  const card = typeOf(s, frame.card)
  const steal = card.kind === "action" && card.effect === "steal"
  return seatsInPlay(s).filter((seat) => !steal || stealable(s, seat).length > 0)
}

/** The cards the holder of a `resolve` frame may take at once, playing on themselves the Steal they hold: none with any other card, or when they cannot steal (they have busted, or no other line holds a card). */
export function takeableNow(s: State, frame: FrameOf<"resolve">): number[] {
  const card = typeOf(s, frame.card)
  return card.kind === "action" && card.effect === "steal" && targetsOf(s, frame).includes(frame.seat) ? stealable(s, frame.seat) : []
}

/**
 * What the holder of the card of a `resolve` frame chooses: the player it is played on (a Modifier card, a Just One More, a Flip Four, a Steal),
 * the two cards a Swap exchanges, or the card a Discard sends away.
 */
export type Choice = { kind: "target"; seats: number[] } | { kind: "swap"; cards: number[]; pairs: number } | { kind: "discard"; cards: number[] }

export function choiceOf(s: State, frame: FrameOf<"resolve">): Choice {
  const card = typeOf(s, frame.card)
  if (card.kind === "action" && card.effect === "swap") return { kind: "swap", ...swappable(s) }
  if (card.kind === "action" && card.effect === "discard") return { kind: "discard", cards: discardable(s) }
  return { kind: "target", seats: targetsOf(s, frame) }
}

/** How many answers a choice has: with none the card is discarded with no effect, with one the engine makes it (points 22 and 10). */
export function answersOf(choice: Choice): number {
  switch (choice.kind) {
    case "target":
      return choice.seats.length
    case "swap":
      return choice.pairs
    case "discard":
      return choice.cards.length
  }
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
 * Who the game waits for: the player of the turn, the holder of a card, the player who steals, or between two rounds the next Dealer. Always one
 * player, nobody once the game is over. Public.
 */
export function waitingFor(s: State): string[] {
  const top = s.stack.at(-1)
  // nobody in the break between two rounds, which its clock ends; the next Dealer, for a round that ended with no clock
  if (top === undefined) return isOver(s) || s.break ? [] : [playerAt(s.seats, s.dealer)]
  if (top.kind === "turn" || top.kind === "resolve" || top.kind === "steal") return [playerAt(s.seats, top.seat)]
  return []
}

/** Gives the engine's own refusal for a step the current state does not allow. */
export function refuse(what: string): EngineError {
  return new EngineError("INVALID_ACTION", `You cannot ${what} now`)
}
