import type { Card, PlayedCard, State } from "./types"

/** The suit a trick asks for: the suit of its first card, or of the second when the excuse was led; none while nothing but the excuse lies */
export function ledOf(trick: readonly PlayedCard[]): Card["suit"] | null {
  return trick.find((played) => played.card.suit !== "excuse")?.card.suit ?? null
}

/** The highest trump of a trick, 0 when none */
const topTrump = (trick: readonly PlayedCard[]) => Math.max(0, ...trick.filter((played) => played.card.suit === "trump").map((played) => played.card.rank))

/**
 * The cards a player may play on a trick: the excuse at any time; a card of the suit asked when they hold one; else a trump, higher than the highest of the trick when they can; else any card. When trumps are asked,
 * a higher trump than the trick's when they hold one.
 */
export function legalCards(state: State, seat: number): Card[] {
  const hand = state.players[seat]!.hand
  const led = ledOf(state.trick)
  if (led === null) return hand
  const excuse = hand.filter((card) => card.suit === "excuse")
  const follow = hand.filter((card) => card.suit === led)
  if (led !== "trump" && follow.length > 0) return [...follow, ...excuse]
  const trumps = hand.filter((card) => card.suit === "trump")
  if (trumps.length > 0) {
    const higher = trumps.filter((card) => card.rank > topTrump(state.trick))
    return [...(higher.length > 0 ? higher : trumps), ...excuse]
  }
  return hand
}

/** Why a card may not be played, or null */
export function refusalOf(state: State, seat: number, card: Card): "MUST_FOLLOW_SUIT" | "MUST_OVERTRUMP" | "MUST_TRUMP" | null {
  if (legalCards(state, seat).includes(card)) return null
  const led = ledOf(state.trick)
  const hand = state.players[seat]!.hand
  if (led !== "trump" && hand.some((held) => held.suit === led)) return "MUST_FOLLOW_SUIT"
  if (card.suit === "trump") return "MUST_OVERTRUMP"
  return hand.some((held) => held.suit === "trump") ? "MUST_TRUMP" : "MUST_FOLLOW_SUIT"
}

/** The play that wins a trick: the highest trump, else the highest card of the suit asked; the excuse never wins, but when it is all there is */
export function winningPlay(trick: readonly PlayedCard[]): PlayedCard {
  const led = ledOf(trick)
  const trumps = trick.filter((played) => played.card.suit === "trump")
  const pool = trumps.length > 0 ? trumps : trick.filter((played) => played.card.suit === led)
  if (pool.length === 0) return trick[0]!
  return pool.reduce((best, played) => (played.card.rank > best.card.rank ? played : best))
}
