import { CATALOGUE, type CardKey, COLORS, type ColorKey, SPECIALS, type SpecialKey } from "@odin/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** One value for each card, the 54 and the card of each expansion, by their key in the engine's catalogue */
const byCard = <T>(make: (key: CardKey) => T) => Object.fromEntries(CATALOGUE.map((key) => [key, make(key)])) as Record<CardKey, T>

/** One value for the card of each expansion, by its key */
const bySpecial = <T>(make: (key: SpecialKey) => T) => Object.fromEntries(SPECIALS.map((key) => [key, make(key)])) as Record<SpecialKey, T>

/** One value for each of the six colours, by their key */
const byColor = <T>(make: (key: ColorKey) => T) => Object.fromEntries(COLORS.map((key) => [key, make(key)])) as Record<ColorKey, T>

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in, so what is missing stays in sight instead of being
 * covered by a copy kept here.
 */
export type ClientCatalog = {
  /** The face of each card, by its key in the engine's catalogue (`card-red-3`, `card-thor`): the `image` of its `card` (or `specialCard`) document in Sanity, `null` while it has none. The number and the colour are printed on it, so the board draws nothing over it */
  faces: Record<CardKey, string | null>
  /** The back of every card: `cardBack` of the `game` document */
  backUrl: string | null
  /** The mat the middle of the table lies on: `mat` of the `game` document (the landscape of the rulebook), `null` while it has none */
  matUrl: string | null
  /** The name of each colour, in the language asked: the `name` of its `color` document (the colours out of the game at two players are said by name) */
  colors: Record<ColorKey, string>
  /** The name of the card of each expansion, in the language asked: the `name` of its `specialCard` document (Thor's Hammer, the Grumpy Goat are said by name, having no colour and number to say) */
  specials: Record<SpecialKey, string>
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: byCard(() => null),
  backUrl: null,
  matUrl: null,
  colors: byColor((key) => missing(`colors.${key}.name`)),
  specials: bySpecial((key) => missing(`specials.${key}.name`)),
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
