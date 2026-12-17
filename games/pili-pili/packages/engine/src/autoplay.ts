import { EngineError, seatOf } from "@pbgo/engine-kit"
import { JOKER_MAX, JOKER_MIN } from "./catalogue"
import { bet, dealNext, giveCard, passCards, pickPartner, pickSwap, playCard, rest } from "./actions"
import { type Ctx, allowedBets, close, isJoker, isKind, missionOf, neighbour, open, playableOf, printedOf, tricksOf, waitingFor } from "./machine"
import type { PiliPiliStep, State } from "./types"

/**
 * Playing for a player who is away: one move, legal and always the same for the same state, never a click. A fallback that keeps the table moving, not an opponent (there are no bots).
 * - A bet: the cards of 40 or more (16 or less with Reversed) and the Joker, the nearest bet the rules allow, the lower one on a tie.
 * - Cards to pass, or to give in a swap: the strongest when no more trick is wanted, the weakest otherwise.
 * - A partner, a player to swap with: the next player clockwise.
 * - A card: while it has fewer tricks than its bet, the strongest it may play, the Joker as 56 (0 with Reversed); once it has its bet, the weakest, the Joker as the weakest value.
 * - Between two rounds, the deal.
 */

/** How strong a card of a hand is to its holder: its number (turned round by Reversed); the Joker is the strongest when a trick is wanted and the weakest when none is. */
function power(s: State, card: number, wanted: boolean): number {
  if (isJoker(s, card)) return wanted ? JOKER_MAX + 1 : -1
  const number = printedOf(s, card)!
  return isKind(s, "reversed") ? JOKER_MAX - number : number
}

/** Whether `seat` still wants a trick: fewer tricks than their bet. */
const wants = (s: State, seat: number): boolean => tricksOf(s)[seat]! < (s.bets[seat] ?? 0)

/** The `count` cards of `cards` an absent player gives away: the weakest while they want tricks, the strongest once they do not. */
function toGive(s: State, seat: number, cards: readonly number[], count: number): number[] {
  const wanted = wants(s, seat)
  return [...cards].sort((a, b) => (wanted ? power(s, a, wanted) - power(s, b, wanted) : power(s, b, wanted) - power(s, a, wanted))).slice(0, count)
}

/** The bet of an absent player. */
export function betFor(s: State, seat: number): number {
  const strong = s.hands[seat]!.filter((card) => power(s, card, true) >= 40).length
  const allowed = allowedBets(s, seat)
  return allowed.reduce((best, amount) => (Math.abs(amount - strong) < Math.abs(best - strong) ? amount : best), allowed[0]!)
}

/** The card an absent player plays, and the Joker's value. */
export function cardFor(s: State, seat: number): { card: number; value?: number } {
  const playable = playableOf(s, seat)
  if (playable.length === 0) throw new RangeError("A player of the turn holds a card")
  const wanted = wants(s, seat)
  const card = playable.reduce((best, card) => (wanted ? power(s, card, wanted) > power(s, best, wanted) : power(s, card, wanted) < power(s, best, wanted)) ? card : best)
  if (!isJoker(s, card)) return { card }
  const high = wanted !== isKind(s, "reversed")
  return { card, value: high ? JOKER_MAX : JOKER_MIN }
}

/** Plays the current step for `playerId`, who is away. Legal and complete: their step is over when this returns. `NOT_WAITING` when the game is not waiting for them. */
export function autoPlay(ctx: Ctx, playerId: string, at?: number): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  const seat = seatOf(s.seats, playerId)
  switch (s.stage) {
    case "bet":
      return bet(ctx, seat, betFor(s, seat))
    case "pass": {
      const mission = missionOf(s)?.mission
      if (mission?.kind !== "pass") throw new RangeError("Cards are passed with a passing mission only")
      return passCards(ctx, seat, toGive(s, seat, s.hands[seat]!, mission.count))
    }
    case "partner":
      return pickPartner(ctx, seat, s.seats[neighbour(s, seat, "cw")])
    case "play": {
      const { card, value } = cardFor(s, seat)
      return playCard(ctx, seat, card, value)
    }
    case "pick":
      return pickSwap(ctx, seat, s.seats[neighbour(s, seat, "cw")])
    case "give":
      return giveCard(ctx, seat, toGive(s, seat, s.hands[seat]!, 1)[0])
    case "scored":
      return dealNext(ctx, seat, at)
  }
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string, at?: number): PiliPiliStep {
  const ctx = open(state)
  autoPlay(ctx, playerId, at)
  rest(ctx, at)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string, at?: number): State {
  return autoPlayStep(state, playerId, at).state
}
