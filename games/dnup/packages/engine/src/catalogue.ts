/**
 * The cards of dnup, as data.
 *
 * - `CARDS`: every face of the game, by key. The keys are a contract: they are also the keys of the cards in the Sanity studio (`CARD_KEYS` of
 *   `apps/studio/schemaTypes/constants.ts`), what a face of a view says and what the art files are named after. Append only, never rename.
 * - `DECK`: the box, how many copies of each face: 40 cards.
 * - `CATALOGUE`: every card of the box, one after the other, by face. A card is its index in it; it is never stored (lean state): the state holds the
 *   opaque id each index holds, and the way up each index is held.
 *
 * The 40 cards are those of the owner's official card sheet, in its order (the rules spec, Components and its open point "The 40 cards", validated
 * 2026-11-29): the rulebook counts 40 cards (p. 1) and lists none.
 */

/** The setup symbol on the long sides of a card: none, or the 2, 4 or 5 dots that take it out of the game at some numbers of players (pp. 1–2). */
export type SetupSymbol = "none" | "d2" | "d4" | "d5"

/**
 * What a card is, for the rules: the two numbers printed on it as the sheet draws it, `top` at the top and `bottom` upside down at the bottom, its setup
 * symbol, and whether it carries the ★ of the card whose holder begins the round (p. 1). Held as printed its value is `top`; turned, `bottom`.
 */
export type CardType = { top: number; bottom: number; setup: SetupSymbol; star: boolean }

const card = (top: number, bottom: number, setup: SetupSymbol = "none", star = false): CardType => ({ top, bottom, setup, star })

/** Every face of the game, in the order of the owner's card sheet (four rows of ten, the copies once). */
export const CARDS = {
  "2-4": card(2, 4),
  "3-4-d4": card(3, 4, "d4"),
  "3-4": card(3, 4),
  "1-5-star": card(1, 5, "none", true),
  "2-5": card(2, 5),
  "3-5-d4": card(3, 5, "d4"),
  "3-5": card(3, 5),
  "4-5-d2": card(4, 5, "d2"),
  "1-6": card(1, 6),
  "2-6-d4": card(2, 6, "d4"),
  "2-6": card(2, 6),
  "3-6-d2": card(3, 6, "d2"),
  "3-6": card(3, 6),
  "4-6": card(4, 6),
  "1-7": card(1, 7),
  "2-7-d4": card(2, 7, "d4"),
  "3-7": card(3, 7),
  "4-7": card(4, 7),
  "5-7": card(5, 7),
  "7-6-d5": card(7, 6, "d5"),
  "7-6": card(7, 6),
  "1-8-d4": card(1, 8, "d4"),
  "1-8": card(1, 8),
  "2-8-d2": card(2, 8, "d2"),
  "3-8": card(3, 8),
  "4-8": card(4, 8),
  "5-8-d5": card(5, 8, "d5"),
  "5-8": card(5, 8),
  "1-9-d4": card(1, 9, "d4"),
  "1-9": card(1, 9),
  "2-9": card(2, 9),
  "3-9": card(3, 9),
  "4-9-d5": card(4, 9, "d5"),
  "1-10-d2": card(1, 10, "d2"),
  "2-10": card(2, 10),
  "3-10-d5": card(3, 10, "d5"),
} as const satisfies Record<string, CardType>

export type CardKey = keyof typeof CARDS

/** `copies` cards of the face `type`. */
export type DeckEntry = { type: CardKey; copies: number }

/** The faces that come twice among the 40, with no setup symbol (the owner's card sheet). */
const TWICE: readonly CardKey[] = ["2-4", "2-5", "1-6", "1-7"]

/** The 40 cards of the box, face by face in the order of `CARDS`: 2/4, 2/5, 1/6 and 1/7 twice, every other card once. */
export const DECK: readonly DeckEntry[] = (Object.keys(CARDS) as CardKey[]).map((type) => ({ type, copies: TWICE.includes(type) ? 2 : 1 }))

/** The face of each card of the box, by catalogue index: the entries of `DECK`, each `copies` times. */
export const CATALOGUE: readonly CardKey[] = DECK.flatMap(({ type, copies }) => Array.from({ length: copies }, () => type))

/** The card whose holder begins the round: the 1/5 with the ★, which carries no setup symbol and is in every game (pp. 1–2). */
export const STAR: CardKey = "1-5-star"

/** The rules of a face. A key that is not one is a mistake of the caller, not of a player. */
export function cardType(key: string): CardType {
  const type: CardType | undefined = Object.hasOwn(CARDS, key) ? CARDS[key as CardKey] : undefined
  if (type === undefined) throw new RangeError(`Unknown card face "${key}"`)
  return type
}

/** The value of a face held one way up or the other: its top number as printed, its bottom number once turned (p. 1). */
export function activeValue(key: CardKey, turned: boolean): number {
  const { top, bottom } = CARDS[key]
  return turned ? bottom : top
}

/**
 * The setup symbols whose cards are taken out of the game for the whole game, by the number of players (pp. 1–2): none at five, the 5 dots at four, the 4
 * and 5 dots at three, the 2, 4 and 5 dots at two.
 */
export function symbolsOut(players: number): SetupSymbol[] {
  if (players >= 5) return []
  if (players === 4) return ["d5"]
  if (players === 3) return ["d4", "d5"]
  return ["d2", "d4", "d5"]
}

/** The cards of a table of `players`, as catalogue indexes in catalogue order: 40 at five players, 36 at four, 30 at three, 26 at two. */
export function cardsInPlay(players: number): number[] {
  const out = symbolsOut(players)
  return CATALOGUE.flatMap((key, index) => (out.includes(CARDS[key].setup) ? [] : [index]))
}
