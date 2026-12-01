/**
 * The cards of Odin, as data.
 *
 * - `COLORS`: the six colours, by key. The rulebook names none (p. 1): the keys are the colours of the owner's card files, the keys of the `color` documents
 *   of the Sanity Studio (`apps/studio/schemaTypes/constants.ts`), read as they are with no mapping. Append only, never rename.
 * - `NUMBERS`: the numbers printed on the cards, 1 to 9.
 * - `CARDS`: the 54 cards, by key, each with its colour and its number. A key is the `_id` of the card's Sanity document and the name of its art file
 *   (`card-red-3`), what a `Face` says. `content/parity/engine.test.ts` keeps the Studio and the seed equal to it.
 * - `CATALOGUE`: every card of the box, colour by colour and 1 to 9 in each. A card is its index in it; it is never stored (lean state): the state holds the
 *   opaque id each index holds.
 *
 * One card of each number in each colour, so a card is the only one of its kind and its key says which it is (rulebook, p. 1). The Viking each number shows (the
 * healer of the 1 to the jarl of the 9) has no effect on play and is not here.
 */

/** The six colours of the cards, in the order of the Studio's list (the order the owner's files sort in). */
export const COLORS = ["black", "blue", "green", "orange", "pink", "red"] as const
export type ColorKey = (typeof COLORS)[number]

/** The numbers printed on the cards: one card of each in each colour (rulebook, p. 1). */
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const
export type CardNumber = (typeof NUMBERS)[number]

/** The key of a card: `card-<colour>-<number>`, the `_id` of its Sanity document. */
export type CardKey = `card-${ColorKey}-${CardNumber}`

/** What the rules know of a card: its colour and its number. */
export type CardType = { color: ColorKey; number: CardNumber }

/** The key of the card of `color` that shows `number`: `cardKey("red", 3)` is `card-red-3`. */
export function cardKey(color: ColorKey, number: CardNumber): CardKey {
  return `card-${color}-${number}`
}

/** Every card of the box, colour by colour in the order of `COLORS`, and 1 to 9 in each: a card is its index here. */
export const CATALOGUE: readonly CardKey[] = COLORS.flatMap((color) => NUMBERS.map((number) => cardKey(color, number)))

/** The 54 cards, by key: the colour and the number of each. */
export const CARDS = Object.fromEntries(COLORS.flatMap((color) => NUMBERS.map((number) => [cardKey(color, number), { color, number }]))) as Readonly<Record<CardKey, CardType>>

/** What the card of `key` is. A key that is not a card is a bug of the game, since no player names a card by its key. */
export function cardType(key: CardKey): CardType {
  const type = Object.hasOwn(CARDS, key) ? CARDS[key] : undefined
  if (type === undefined) throw new RangeError(`There is no card ${String(key)}`)
  return type
}

/** The number of cards each player is dealt for every deal (rulebook, p. 1). */
export const HAND_SIZE = 9

/** How many colours are out of the game at two players: two, drawn at random (the reading validated for the 2 player variant, p. 1). */
export const COLORS_OUT_AT_TWO = 2
