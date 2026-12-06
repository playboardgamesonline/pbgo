import { type CardType, isSpecial, numberValue } from "./catalogue"

/**
 * What the cards of a line say, for the rules: a bust, a Flip 7, the points. Pure: it reads the rules of the cards, never a state. Taken from
 * Flip 7's `scoring.ts` and adapted to this deck (booklet pp. 1, 6, 8–9, 12).
 *
 * The order of the booklet ("Calculate scores as follows", p. 6): add the Number cards; halve the sum with the ÷2, rounded down; subtract the
 * other Modifier cards, never below zero; then 15 more with a Flip 7. The Zero makes the score of the round 0 unless the line made a Flip 7
 * (p. 8). A player who busted scores nothing: that is decided where the status is known (`roundScore` in `machine.ts`), not here.
 */

/** Number cards that make a Flip 7: they end the round at once. */
export const FLIP_7 = 7

/** What a Flip 7 is worth on top of the cards. */
export const FLIP_7_BONUS = 15

/** The value of a line's 13s that the Lucky 13 lets it hold twice (p. 9). */
const LUCKY_VALUE = 13

/** The values of the Number cards of a line, the Special Number cards included, in the order they came. Modifier and Action cards never count. */
export function numberValues(cards: readonly CardType[]): number[] {
  return cards.flatMap((card) => {
    const value = numberValue(card)
    return value === null ? [] : [value]
  })
}

/**
 * Two Number cards of one number in a line are a bust (pp. 1, 3), the Unlucky 7 counting as a 7 and the Lucky 13 as a 13. A line that holds the
 * Lucky 13 may hold one other 13, whichever came first: a third 13 busts it, and so do two 13s without the Lucky 13 (p. 9, open point 7).
 */
export function isBust(cards: readonly CardType[]): boolean {
  const counts = new Map<number, number>()
  for (const value of numberValues(cards)) counts.set(value, (counts.get(value) ?? 0) + 1)
  const lucky = cards.some((card) => isSpecial(card, "lucky-13"))
  for (const [value, count] of counts) {
    if (count < 2) continue
    if (value === LUCKY_VALUE && count === 2 && lucky) continue
    return true
  }
  return false
}

/**
 * Seven Number cards in a line that has not busted (pp. 1, 4). The Special Number cards count (p. 8), and so do the Lucky 13 and another 13, as
 * two cards (p. 9, open point 8): a line that has not busted holds seven different numbers but for that pair.
 */
export function isFlip7(cards: readonly CardType[]): boolean {
  return numberValues(cards).length >= FLIP_7 && !isBust(cards)
}

/** The points of a line that did not bust, in the order of the booklet (p. 6), The Zero aside (p. 8). */
export function lineScore(cards: readonly CardType[]): number {
  const flip7 = isFlip7(cards)
  if (!flip7 && cards.some((card) => isSpecial(card, "zero"))) return 0
  const sum = numberValues(cards).reduce((total, value) => total + value, 0)
  let divide = 1
  let minus = 0
  for (const card of cards) {
    if (card.kind !== "modifier") continue
    divide *= card.divide
    minus += card.minus
  }
  return Math.max(0, Math.floor(sum / divide) - minus) + (flip7 ? FLIP_7_BONUS : 0)
}
