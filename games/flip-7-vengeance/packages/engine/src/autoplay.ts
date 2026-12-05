import { EngineError, nextSeat, playerAt } from "@pbgo/engine-kit"
import { chooseTarget, dealRound, discard, hit, rest, stay, steal, swap } from "./actions"
import { isSpecial } from "./catalogue"
import { type Ctx, canStay, choiceOf, close, isInPlay, lineOf, lineTypes, open, typeOf, waitingFor } from "./machine"
import { isBust } from "./scoring"
import type { FrameOf, State, VengeanceStep } from "./types"

/**
 * What the game plays for an absent player: the simplest legal step, always the same for the same state, with no random number (the plays the
 * owner validated with the plan). It is a fallback that keeps the table moving, not an AI.
 */

/** The seats clockwise after `seat`, `seat` itself last. */
function clockwiseFrom(s: State, seat: number): number[] {
  return s.seats.map((_, i) => (seat + 1 + i) % s.seats.length)
}

/**
 * Who gets the card an absent player holds: the next player clockwise who can get it, the holder last, as Flip 7 gives a Flip Three. A Steal is
 * used by the holder themselves when they can.
 */
function targetFor(s: State, frame: FrameOf<"resolve">, seats: readonly number[]): number {
  const card = typeOf(s, frame.card)
  if (card.kind === "action" && card.effect === "steal" && seats.includes(frame.seat)) return frame.seat
  const first = nextSeat(s.seats.length, frame.seat, (seat) => !seats.includes(seat))
  if (first === null) throw new RangeError("A card nobody can get is settled by the engine, not by a player")
  return first
}

/** Whether a card would bust the line of `seat` if it came there. The Unlucky 7 never does: it clears the line first. */
function wouldBust(s: State, seat: number, id: number): boolean {
  const card = typeOf(s, id)
  return !isSpecial(card, "unlucky-7") && isBust([...lineTypes(s, seat), card])
}

/** The card an absent player takes with a Steal: the first, clockwise from them and in the order of each line, that does not make them bust, else the first. */
function cardToSteal(s: State, seat: number): number {
  const cards = clockwiseFrom(s, seat)
    .filter((other) => other !== seat && isInPlay(s, other))
    .flatMap((other) => lineOf(s, other))
  const card = cards.find((id) => !wouldBust(s, seat, id)) ?? cards[0]
  if (card === undefined) throw new RangeError("A Steal with nothing to take is settled by the engine, not by a player")
  return card
}

/** The lines in play that hold a card, clockwise from the holder of a card, the holder's own last. */
function linesFrom(s: State, holder: number): number[][] {
  return clockwiseFrom(s, holder)
    .filter((seat) => isInPlay(s, seat) && lineOf(s, seat).length > 0)
    .map((seat) => lineOf(s, seat))
}

/**
 * Plays the current step for `playerId`, who is absent (Flip 7's `autoplay.ts`, with the choices of this game's cards). Legal and complete: the
 * step is over when this returns.
 * - turn: they stay when they may, else they hit
 * - a Modifier card, a Just One More, a Flip Four or a Steal to play: see `targetFor`
 * - a Steal played on them: see `cardToSteal`
 * - a Discard: the first card of the next line clockwise that holds one, their own line last
 * - a Swap: the first card of each of the first two lines clockwise that hold one, their own line last
 * - between two rounds that ended with no clock: they deal (the clock deals the others, and nobody is waited for meanwhile)
 * `NOT_WAITING` when the game is not waiting for them.
 */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  const top = s.stack.at(-1)
  if (top === undefined) return dealRound(ctx, playerId)
  switch (top.kind) {
    case "turn":
      return canStay(s, top.seat) ? stay(ctx, playerId) : hit(ctx, playerId)
    case "steal":
      return steal(ctx, playerId, cardToSteal(s, top.seat))
    case "resolve": {
      const choice = choiceOf(s, top)
      const lines = linesFrom(s, top.seat)
      switch (choice.kind) {
        case "target":
          return chooseTarget(ctx, playerId, playerAt(s.seats, targetFor(s, top, choice.seats)))
        case "discard":
          return discard(ctx, playerId, lines[0]![0])
        case "swap":
          return swap(ctx, playerId, [lines[0]![0], lines[1]![0]])
      }
    }
  }
  throw new RangeError("The round is not settled")
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. A move that ends a round at the time `at` starts the break. */
export function autoPlayStep(state: State, playerId: string, at?: number): VengeanceStep {
  const ctx = open(state)
  autoPlay(ctx, playerId)
  rest(ctx, at)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string, at?: number): State {
  return autoPlayStep(state, playerId, at).state
}
