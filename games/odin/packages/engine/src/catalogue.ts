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
 *
 * - `SPECIALS`: the card each expansion shuffles into the deck (its own rules sheet), by key, with the option of the table that brings it (`EXPANSIONS`): Thor's
 *   Hammer (`card-thor`), a 10 of no colour, and the Grumpy Goat (`card-goat`), a 0 of any colour. They close the catalogue, after the 54, and are in play only at a
 *   table that chose their expansion: at any other, like the colours out at two players, they lie in no pile.
 */

/** The six colours of the cards, in the order of the Studio's list (the order the owner's files sort in). */
export const COLORS = ["black", "blue", "green", "orange", "pink", "red"] as const
export type ColorKey = (typeof COLORS)[number]

/** The numbers printed on the cards: one card of each in each colour (rulebook, p. 1). */
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const
export type CardNumber = (typeof NUMBERS)[number]

/** The key of a numbered card: `card-<colour>-<number>`, the `_id` of its Sanity document. */
export type NumberKey = `card-${ColorKey}-${CardNumber}`

/** Thor's Hammer, the card of the expansion of that name (its rules sheet): it beats any set, is always played alone, then stays in the middle as a 10. */
export const THOR = "card-thor"
/** The Grumpy Goat, the card of the expansion of that name (its rules sheet): a joker that is a 0 of any colour, always the last digit of a set. */
export const GOAT = "card-goat"
/** The cards of the expansions, in the order they close the catalogue. */
export const SPECIALS = [THOR, GOAT] as const
export type SpecialKey = (typeof SPECIALS)[number]

/** The key of a card: a numbered card, or the card of an expansion. */
export type CardKey = NumberKey | SpecialKey

/**
 * The expansions, each the option of the table that brings its card, keyed by the expansion's slug in the platform's catalog (`odin-thors-hammer`,
 * `odin-grumpy-goat`): the id a lobby ticks it by.
 */
export const EXPANSIONS = { "odin-thors-hammer": THOR, "odin-grumpy-goat": GOAT } as const satisfies Record<string, SpecialKey>
export type ExpansionKey = keyof typeof EXPANSIONS

/**
 * What the rules know of a card: its colour and its number. The cards of the expansions have no colour of their own (`null`): Thor's number is 10 (it reads as a 10
 * in the middle), the Goat's 0 (it stands for a 0, of whichever colour the set is).
 */
export type CardType = { color: ColorKey | null; number: number }

/** The key of the card of `color` that shows `number`: `cardKey("red", 3)` is `card-red-3`. */
export function cardKey(color: ColorKey, number: CardNumber): NumberKey {
  return `card-${color}-${number}`
}

/** The 54 numbered cards, colour by colour in the order of `COLORS`, and 1 to 9 in each: the base game's box. */
export const NUMBER_CARDS: readonly NumberKey[] = COLORS.flatMap((color) => NUMBERS.map((number) => cardKey(color, number)))

/** Every card the game knows: the 54 numbered cards, then the cards of the expansions. A card is its index here. */
export const CATALOGUE: readonly CardKey[] = [...NUMBER_CARDS, ...SPECIALS]

/** Every card, by key: the colour and the number of each. */
export const CARDS = Object.fromEntries([
  ...COLORS.flatMap((color) => NUMBERS.map((number) => [cardKey(color, number), { color, number }])),
  [THOR, { color: null, number: 10 }],
  [GOAT, { color: null, number: 0 }],
]) as Readonly<Record<CardKey, CardType>>

/** The points a card scores when it is still in a hand at the end of a deal: 1 for a numbered card (p. 1), 5 for the card of an expansion (their rules sheets). */
export const SPECIAL_POINTS = 5

/** The expansions in the order their cards close the catalogue (an order comes from an array, never from the keys of an object). */
export const EXPANSION_KEYS = ["odin-thors-hammer", "odin-grumpy-goat"] as const satisfies readonly ExpansionKey[]

/** The cards of the expansions a table chose (`options`, resolved), in the order of the catalogue: the ones it shuffles into the deck. */
export function chosenSpecials(options: Readonly<Record<string, unknown>>): SpecialKey[] {
  return EXPANSION_KEYS.filter((key) => options[key] === true).map((key) => EXPANSIONS[key])
}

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
