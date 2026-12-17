import { COLORS, type CardKey, type ColorKey, GOAT, THOR, cardType } from "./catalogue"

/**
 * The sets of Odin and their value (rulebook, p. 1), as pure functions of the cards: the engine checks a play with them, and the board can tell with them what a
 * selection of cards is worth and whether it may be played. They read the cards by their keys, so a card that is not a number of a colour (an expansion's) would
 * change them here and nowhere else.
 */

/** Why a play is refused: the game's own codes, listed in `ODIN_ERROR_CODES`. */
export type PlayRefusal = "LEAD_ONE_CARD" | "WRONG_COUNT" | "NOT_A_SET" | "TOO_LOW"

/**
 * A set: one card, or several cards that all have the same number or all have the same colour (p. 1). No card is no set. Thor's Hammer is always played alone; the
 * Grumpy Goat is a 0 of any colour, so it joins a set of one colour (whatever the colour) and never a set of one number, the others being no 0 (their rules sheets).
 */
export function isSet(cards: readonly CardKey[]): boolean {
  if (cards.length === 0) return false
  if (cards.length === 1) return true
  if (cards.includes(THOR)) return false
  const [first, ...rest] = cards.filter((key) => key !== GOAT).map(cardType)
  if (first === undefined) return false
  const oneColor = rest.every((card) => card.color === first.color)
  return cards.includes(GOAT) ? oneColor : oneColor || rest.every((card) => card.number === first.number)
}

/**
 * The value of a set: its numbers written side by side as digits, the highest first, so the highest number they can make (p. 1): a 2 and an 8 are 82, not 28; a 2,
 * a 4 and a 9 are 942; three 5s are 555. One card is worth its number, and no card (the empty middle) 0. Of the numbered cards none is a 0, so a set of more of them
 * is always worth more. The Grumpy Goat is the 0, always the last digit (a 2 and a 7 with it are 720) and worth 0 alone; Thor's Hammer, always alone, reads as a 10.
 */
export function setValue(cards: readonly CardKey[]): number {
  return cards
    .map((key) => cardType(key).number as number)
    .sort((a, b) => b - a)
    .reduce((value, digit) => value * 10 + digit, 0)
}

/** Where a colour sorts: in the order of `COLORS`, and no colour (the card of an expansion) after them. */
const colorRank = (color: ColorKey | null) => (color === null ? COLORS.length : COLORS.indexOf(color))

/** The cards in the order their value reads: the highest number first, and in the order of the colours for one number. A new array. */
export function readingOrder<T extends CardKey>(cards: readonly T[]): T[] {
  return [...cards].sort((a, b) => {
    const [x, y] = [cardType(a), cardType(b)]
    return y.number - x.number || colorRank(x.color) - colorRank(y.color)
  })
}

/**
 * Why `cards` may not be played from `hand` on `middle`, or `null` when they may (p. 1). `cards` are different cards of `hand`; `middle` is the set in the middle of
 * the table, empty when a round starts.
 * - A round starts with one card, or with the whole hand when it is all of one number or all of one colour (`LEAD_ONE_CARD`).
 * - On the set in the middle: as many cards or one more (`WRONG_COUNT`), one card or several of one number or of one colour whatever the set in the middle is
 *   (`NOT_A_SET`), and a value strictly higher (`TOO_LOW`), checked in this order, the order of the rulebook.
 * - Thor's Hammer (its rules sheet): played alone, it beats any set, whatever its count and its value; in the middle it is a 10 that only a set of exactly two
 *   cards beats (`WRONG_COUNT` for one or three), worth more than 10.
 */
export function playRefusal(hand: readonly CardKey[], cards: readonly CardKey[], middle: readonly CardKey[]): PlayRefusal | null {
  if (middle.length === 0) {
    if (cards.length === 1) return null
    return cards.length > 1 && cards.length === hand.length && isSet(hand) ? null : "LEAD_ONE_CARD"
  }
  if (cards.length === 1 && cards[0] === THOR) return null
  if (middle.length === 1 && middle[0] === THOR) {
    if (cards.length !== 2) return "WRONG_COUNT"
  } else if (cards.length !== middle.length && cards.length !== middle.length + 1) return "WRONG_COUNT"
  if (!isSet(cards)) return "NOT_A_SET"
  if (setValue(cards) <= setValue(middle)) return "TOO_LOW"
  return null
}

/** Whether the whole hand may be led at once: it is all of one number or all of one colour, and more than one card (one card is an ordinary lead) (p. 1). */
export function canLeadWhole(hand: readonly CardKey[]): boolean {
  return hand.length > 1 && isSet(hand)
}

/**
 * Every play `hand` may make on `middle`, each as the indexes of its cards in `hand`, in the order of the hand. On a lead: each card alone, then the whole hand when
 * it may be led at once. On the set in the middle: every set the rules allow (`playRefusal`). A hand holds nine cards at most, so the 512 ways to
 * choose among them are all looked at, in the same order every time.
 */
export function legalPlays(hand: readonly CardKey[], middle: readonly CardKey[]): number[][] {
  if (middle.length === 0) {
    const singles = hand.map((_, index) => [index])
    return canLeadWhole(hand) ? [...singles, hand.map((_, index) => index)] : singles
  }
  const plays: number[][] = []
  for (let mask = 1; mask < 2 ** hand.length; mask++) {
    const indexes = hand.flatMap((_, index) => (mask & (1 << index) ? [index] : []))
    if (playRefusal(hand, indexes.map((index) => hand[index]!), middle) === null) plays.push(indexes)
  }
  return plays
}
