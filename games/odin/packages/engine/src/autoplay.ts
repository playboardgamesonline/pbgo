import { EngineError } from "@pbgo/engine-kit"
import { dealNext, pass, play } from "./actions"
import { cardType } from "./catalogue"
import { type Ctx, close, handOf, keyOf, keysOf, open, phaseOf, waitingFor } from "./machine"
import { canLeadWhole, legalPlays, setValue } from "./sets"
import type { OdinStep, State } from "./types"

/**
 * Playing for an absent player: legal, deterministic and complete (the whole turn, not one click), with the plainest play that keeps the table moving. Between two
 * deals it deals. On a lead it plays the whole hand when it is all of one number or one colour (the deal ends and the player scores nothing), else the card of the
 * lowest number, the first in hand when two share it. On the set in the middle it plays the set of the most cards that the rules allow, the lowest worth among them,
 * and takes back the card of the highest number; it passes when nothing beats the middle. No random number.
 */

/** The card of the lowest number among `hand`, the first one when two share it. */
function lowestOf(ctx: Ctx, hand: readonly number[]): number {
  const [first, ...rest] = hand
  if (first === undefined) throw new RangeError("A player who leads has a card")
  let choice = first
  for (const id of rest) if (cardType(keyOf(ctx.s, id)).number < cardType(keyOf(ctx.s, choice)).number) choice = id
  return choice
}

/** Plays the current step for `playerId`, who is absent. Legal and complete: the step is over when this returns. `NOT_WAITING` when the game is not waiting for them. */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  const phase = phaseOf(s)
  if (phase === "between") return dealNext(ctx)
  const hand = [...handOf(s, s.turn)]
  const keys = keysOf(s, hand)
  if (phase === "lead") return play(ctx, playerId, { cards: canLeadWhole(keys) ? hand : [lowestOf(ctx, hand)] })
  const plays = legalPlays(keys, keysOf(s, s.middle))
  if (plays.length === 0) return pass(ctx, playerId)
  const worth = (indexes: readonly number[]) => setValue(indexes.map((index) => keys[index]!))
  let best = plays[0]!
  for (const candidate of plays.slice(1)) {
    if (candidate.length > best.length || (candidate.length === best.length && worth(candidate) < worth(best))) best = candidate
  }
  const cards = best.map((index) => hand[index]!)
  // the middle is kept highest number first: its first card is the one taken back, unless the play empties the hand
  play(ctx, playerId, { cards, pick: cards.length === hand.length ? undefined : s.middle[0] })
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string): OdinStep {
  const ctx = open(state)
  autoPlay(ctx, playerId)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string): State {
  return autoPlayStep(state, playerId).state
}
