import { CARD_KEYS, type CardKey, SPECIAL_KEYS, type SpecialKey, SUITS, type Suit } from "@skull-king/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** One value for each of the 66 faces of the deck, by their key in the engine's catalogue */
const byCard = <T>(make: (key: CardKey) => T) => Object.fromEntries(CARD_KEYS.map((key) => [key, make(key)])) as Record<CardKey, T>

/** One value for each of the four suits, by their key */
const bySuit = <T>(make: (key: Suit) => T) => Object.fromEntries(SUITS.map((key) => [key, make(key)])) as Record<Suit, T>

/** One value for each of the ten special faces, by their key */
const bySpecial = <T>(make: (key: SpecialKey) => T) => Object.fromEntries(SPECIAL_KEYS.map((key) => [key, make(key)])) as Record<SpecialKey, T>

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in, so what is missing stays in sight instead of being
 * covered by a copy kept here.
 */
export type ClientCatalog = {
  /** The face of each card, by its key in the engine's catalogue (`parrot-7`, `skull-king`): the `image` of its `suitedCard` or `specialCard` document in Sanity, `null` while it has none. The face prints the number, the suit and the name, so the board draws nothing over it */
  faces: Record<CardKey, string | null>
  /** The back of the 70 cards of the deck: `cardBack` of the `game` document */
  backUrl: string | null
  /** The bid reminder cards (pp. 5–6): the faces that print the bids 0 to 4 and 5 to 9, and their back, the crowned skull that reads crosswise (`bidCardLow`, `bidCardHigh` and `bidCardBack` of the `game` document) */
  bids: { low: string | null; high: string | null; back: string | null }
  /** Each suit: its name in the language asked (the `name` of its `suit` document) and its pictogram, the disc of its colour, which marks the lead suit of a trick */
  suits: Record<Suit, { name: string; pictogram: string | null }>
  /** The name of each special face in the language asked: the `name` of its `specialCard` document (the five Pirates and the two Mermaids by their own names) */
  specials: Record<SpecialKey, string>
  /** What each special face does, in the language asked: the `effect` of its `specialCard` document, told above the hand while the card is looked at (the kit's card hint) */
  effects: Record<SpecialKey, string>
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: byCard(() => null),
  backUrl: null,
  bids: { low: null, high: null, back: null },
  suits: bySuit((key) => ({ name: missing(`suits.${key}.name`), pictogram: null })),
  specials: bySpecial((key) => missing(`specials.${key}.name`)),
  effects: bySpecial((key) => missing(`specials.${key}.effect`)),
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
