import { ledSuit, playableCards } from "@pbgo/engine-kit"
import { type CardId, type Suit, cardOf, isJester } from "./catalogue"

/** The rules of a trick: pure functions of the cards. */

const suitOf = (id: CardId) => cardOf(id).suit

/** The suit to follow: that of the first card played that is not a Jester, null while there is none */
export const ledOf = (cards: readonly CardId[]): Suit | null =>
  ledSuit(
    cards.map((card) => ({ playerId: "", card })),
    suitOf,
  ) as Suit | null

/** The cards of `hand` that may be played: those of the lead suit and the Jesters when the hand holds the suit, else any */
export const playable = (hand: readonly CardId[], led: Suit | null): CardId[] => playableCards(hand, led, { suitOf, free: isJester })

/** Whether a card counts in the lead suit: it is of it, or it is a Jester */
export const follows = (card: CardId, led: Suit | null): boolean => isJester(card) || suitOf(card) === led

/** The place, in the trick, of the card that takes it: the second highest of the cards that followed, or the only one. No two of them share a value */
export function winnerIndex(cards: readonly CardId[]): number {
  const led = ledOf(cards)
  const following = cards.flatMap((card, index) => (follows(card, led) ? [{ index, value: cardOf(card).value }] : [])).sort((a, b) => b.value - a.value)
  const winner = following[1] ?? following[0]
  if (winner === undefined) throw new RangeError("Nobody takes a trick with no card")
  return winner.index
}

/** What a trick that is over gives: the card that takes it, what its player collects (that card, then every card that did not follow, as they were played) and what is discarded */
export function shareOf(cards: readonly CardId[]): { winner: number; kept: CardId[]; discarded: CardId[] } {
  const led = ledOf(cards)
  const winner = winnerIndex(cards)
  return {
    winner,
    kept: [cards[winner]!, ...cards.filter((card) => !follows(card, led))],
    discarded: cards.filter((card, index) => index !== winner && follows(card, led)),
  }
}

/** A pile once `kept` is added to it, one card after the other: a card whose value is there already leaves with the one that was there. Of three cards of a value one stays */
export function collect(pile: readonly CardId[], kept: readonly CardId[]): { pile: CardId[]; cancelled: CardId[] } {
  const next = [...pile]
  const cancelled: CardId[] = []
  for (const card of kept) {
    const twin = next.findIndex((other) => cardOf(other).value === cardOf(card).value)
    if (twin < 0) next.push(card)
    else cancelled.push(...next.splice(twin, 1), card)
  }
  return { pile: next, cancelled }
}
