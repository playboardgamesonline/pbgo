import { ledSuit, playableCards } from "@pbgo/engine-kit"
import { isPointCard, TWO_OF_CLUBS } from "./machine"
import type { Card, State } from "./types"

/**
 * Why a card may not be played now, or null when it may. The rules, in the order a player meets them: the two of clubs leads the first trick; the led suit must be followed; no points on the first trick while the hand holds anything else;
 * hearts are not led before one was played, unless the hand holds nothing but hearts.
 */
export type Refusal = "MUST_LEAD_TWO_OF_CLUBS" | "MUST_FOLLOW_SUIT" | "NO_POINTS_FIRST_TRICK" | "HEARTS_NOT_BROKEN"

export function refusalOf(state: State, hand: readonly Card[], card: Card): Refusal | null {
  const leading = state.trick.length === 0
  const first = state.tricksPlayed === 0
  if (leading && first && hand.some((held) => held.id === TWO_OF_CLUBS) && card.id !== TWO_OF_CLUBS) return "MUST_LEAD_TWO_OF_CLUBS"
  const led = ledSuit(state.trick, (played) => played.suit)
  if (!playableCards(hand, led, { suitOf: (held) => held.suit }).includes(card)) return "MUST_FOLLOW_SUIT"
  if (first && isPointCard(card)) {
    const followable = led !== null && hand.some((held) => held.suit === led)
    if (!followable && hand.some((held) => !isPointCard(held))) return "NO_POINTS_FIRST_TRICK"
  }
  if (leading && card.suit === "hearts" && !state.heartsBroken && hand.some((held) => held.suit !== "hearts")) return "HEARTS_NOT_BROKEN"
  return null
}

/** The cards of the hand that may be played now, in the order of the hand. Never empty while the player has a card */
export function legalCards(state: State, hand: readonly Card[]): Card[] {
  const legal = hand.filter((card) => refusalOf(state, hand, card) === null)
  return legal.length > 0 ? legal : [...hand]
}
