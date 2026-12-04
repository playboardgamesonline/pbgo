/**
 * The cards of Skull King, as data.
 *
 * - `CARDS`: every face of the base game, by key. The keys are a contract: they are those of the game's Sanity Studio (`apps/studio/schemaTypes/constants.ts`: the suits and the
 *   numbers of the `suitedCard` list, the keys of the `specialCard` list), what a `Face` of a view says and what the owner's art files are named after. Append only, never rename;
 *   `content/parity/engine.test.ts` keeps both sides equal.
 * - `DECK`: the box, how many copies of each face: the 70 cards of the base game (booklet, p. 3). The Loot cards, the Kraken, the White Whale and the blank cards are taken out at
 *   setup (p. 5): they are not here.
 * - `CATALOGUE`: every card of the box, one after the other, by face. A card is its index in it; it is never stored (lean state): the state holds the opaque id each index holds.
 *
 * The rules read what a card is (`CardType`), never its key: the suit and the number of a suited card, the role of a special card.
 */

/** The four suits, in the order of the booklet's contents (p. 3) and of the Studio's `suit` list: Parrot (green), Pirate Map (purple), Treasure Chest (yellow), the standard suits, and Jolly Roger (black), the trump suit (p. 8). */
export const SUITS = ["parrot", "map", "chest", "jolly-roger"] as const
export type Suit = (typeof SUITS)[number]

/** The trump suit: any of its cards beats every card of the three standard suits (pp. 4, 9). */
export const TRUMP: Suit = "jolly-roger"

/** The numbers printed on the suited cards, one card of each in each suit (pp. 3, 8). */
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const
export type CardNumber = (typeof NUMBERS)[number]

/** The highest number, the one that earns a bonus when captured (p. 13). */
export const TOP_NUMBER: CardNumber = 14

/**
 * What a special card is (p. 10, p. 11): a Pirate (five, who play alike), the Tigress (a Pirate or an Escape, as its player declares), the Skull King, a Mermaid (two, who play alike)
 * or an Escape.
 */
export type SpecialRole = "pirate" | "tigress" | "skull-king" | "mermaid" | "escape"

/** The faces of the special cards, in the order of the Studio's `specialCard` list (the five Pirates as p. 18 names them, the Mermaids as the banners of their faces do), with their role. */
export const SPECIALS = {
  "pirate-rosie": "pirate",
  "pirate-bendt": "pirate",
  "pirate-rascal": "pirate",
  "pirate-juanita": "pirate",
  "pirate-harry": "pirate",
  tigress: "tigress",
  "skull-king": "skull-king",
  "mermaid-alyra": "mermaid",
  "mermaid-sirena": "mermaid",
  escape: "escape",
} as const satisfies Record<string, SpecialRole>

export type SpecialKey = keyof typeof SPECIALS

/** The face of a suited card: its suit and its number, `parrot-7`, `jolly-roger-14`. */
export type SuitedKey = `${Suit}-${CardNumber}`

/** Every face of the game. */
export type CardKey = SuitedKey | SpecialKey

/** What a card is, for the rules: a suited card of a suit with its number, or a special card with its role. */
export type CardType = { kind: "suited"; suit: Suit; number: CardNumber } | { kind: "special"; role: SpecialRole }

/** The key of the suited card of `suit` numbered `number`. */
export const suitedKey = (suit: Suit, number: CardNumber): SuitedKey => `${suit}-${number}`

/** The keys of the special cards, in the order of `SPECIALS`. */
export const SPECIAL_KEYS = Object.keys(SPECIALS) as SpecialKey[]

/** The keys of the 56 suited cards: suit by suit in the order of `SUITS`, 1 to 14 in each. */
export const SUITED_KEYS: readonly SuitedKey[] = SUITS.flatMap((suit) => NUMBERS.map((number) => suitedKey(suit, number)))

/** Every face, the suited cards first and the special cards after, as the Studio lists them. */
export const CARDS: Readonly<Record<CardKey, CardType>> = Object.fromEntries([
  ...SUITS.flatMap((suit) => NUMBERS.map((number) => [suitedKey(suit, number), { kind: "suited", suit, number }] as const)),
  ...SPECIAL_KEYS.map((key) => [key, { kind: "special", role: SPECIALS[key] }] as const),
]) as Record<CardKey, CardType>

/** The keys of every face, in the order of `CARDS`. */
export const CARD_KEYS: readonly CardKey[] = [...SUITED_KEYS, ...SPECIAL_KEYS]

/** `copies` cards of the face `type`. */
export type DeckEntry = { type: CardKey; copies: number }

/** The copies of each special face in the box (p. 3): one of each, but the Escape, whose five cards share one face. */
const SPECIAL_COPIES: Readonly<Record<SpecialKey, number>> = {
  "pirate-rosie": 1,
  "pirate-bendt": 1,
  "pirate-rascal": 1,
  "pirate-juanita": 1,
  "pirate-harry": 1,
  tigress: 1,
  "skull-king": 1,
  "mermaid-alyra": 1,
  "mermaid-sirena": 1,
  escape: 5,
}

/** The 70 cards of the base game (p. 3): the 56 suited cards once each, then the 14 special cards: 5 Pirates, the Tigress, the Skull King, 2 Mermaids and 5 Escapes. */
export const DECK: readonly DeckEntry[] = [...SUITED_KEYS.map((type) => ({ type, copies: 1 })), ...SPECIAL_KEYS.map((type) => ({ type, copies: SPECIAL_COPIES[type] }))]

/** The face of each card of the box, by catalogue index: the entries of `DECK`, each `copies` times. */
export const CATALOGUE: readonly CardKey[] = DECK.flatMap(({ type, copies }) => Array.from({ length: copies }, () => type))

/** The rules of a face. A key that is not one is a mistake of the caller, not of a player. */
export function cardType(key: string): CardType {
  const type: CardType | undefined = Object.hasOwn(CARDS, key) ? CARDS[key as CardKey] : undefined
  if (type === undefined) throw new RangeError(`Unknown card face "${key}"`)
  return type
}
