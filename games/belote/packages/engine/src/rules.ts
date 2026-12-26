import { ledSuit } from "@pbgo/engine-kit"
import { powerOf, teamOf } from "./machine"
import type { Card, PlayedCard, State, Suit } from "./types"

/** The card that wins a trick so far: the strongest trump, else the strongest card of the suit led */
export function winningPlay(trick: readonly PlayedCard[], trump: Suit | null): PlayedCard {
  const led = trick[0]!.card.suit
  let best = trick[0]!
  for (const play of trick.slice(1)) {
    const { card } = play
    const held = best.card
    const beats = card.suit === held.suit ? powerOf(card, trump) > powerOf(held, trump) : card.suit === trump && held.suit !== trump ? true : false
    if (beats && (card.suit === led || card.suit === trump)) best = play
  }
  return best
}

export type Refusal = "MUST_FOLLOW_SUIT" | "MUST_OVERTRUMP" | "MUST_TRUMP"

/**
 * The cards a player may play now, by the rules of the French federation: follow the suit led; on a trump lead, play a higher trump when one can; with no card of the suit led, trump, and over the highest trump of the
 * trick when one can, else under it, unless one's partner is winning the trick, which leaves the player free. Never empty while the player holds a card.
 */
export function legalCards(state: State, seat: number): Card[] {
  const hand = state.players[seat]!.hand
  const { trick, trump } = state
  if (trick.length === 0 || trump === null) return [...hand]
  const led = ledSuit(trick, (card: Card) => card.suit)!
  const highestTrump = Math.max(0, ...trick.filter((play) => play.card.suit === trump).map((play) => powerOf(play.card, trump)))
  const follow = hand.filter((card) => card.suit === led)
  if (led === trump) {
    if (follow.length === 0) return [...hand]
    const over = follow.filter((card) => powerOf(card, trump) > highestTrump)
    return over.length > 0 ? over : follow
  }
  if (follow.length > 0) return follow
  const winner = winningPlay(trick, trump)
  const partnerWins = teamOf(state.players.findIndex((player) => player.id === winner.playerId)) === teamOf(seat)
  if (partnerWins) return [...hand]
  const trumps = hand.filter((card) => card.suit === trump)
  if (trumps.length === 0) return [...hand]
  const over = trumps.filter((card) => powerOf(card, trump) > highestTrump)
  return over.length > 0 ? over : trumps
}

/** Why a card may not be played now, or null when it may */
export function refusalOf(state: State, seat: number, card: Card): Refusal | null {
  if (legalCards(state, seat).some((legal) => legal.id === card.id)) return null
  const led = state.trick[0]?.card.suit
  const hand = state.players[seat]!.hand
  if (led !== undefined && card.suit !== led && hand.some((held) => held.suit === led)) return "MUST_FOLLOW_SUIT"
  if (card.suit === state.trump) return "MUST_OVERTRUMP"
  return "MUST_TRUMP"
}
