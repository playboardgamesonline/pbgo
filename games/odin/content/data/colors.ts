import type { SeedDoc } from "@pbgo/content-kit"
import { COLOR_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { ColorKey } from "../../apps/studio/schemaTypes/constants.ts"

/** A name in the languages that have one: Spanish and German are left out, gaps for the Studio, and never a translation the seed cannot source. */
type Named = { fr: string; en: string }

// The names of the six colours. Neither rulebook names a colour (p. 1 of the English and of the French one): the English names are the words of the owner's card files (`CARD_BLACK_1.png` is Black),
// and the French names are a DRAFT the content agent chose, the plain French word for each, for the owner to read before they are published. Spanish and German have no source: they stay empty.
// The black of the cards is a very dark brown on the faces: the name is the files' word.
const NAMES: Record<ColorKey, Named> = {
  black: { en: "Black", fr: "Noir" },
  blue: { en: "Blue", fr: "Bleu" },
  green: { en: "Green", fr: "Vert" },
  orange: { en: "Orange", fr: "Orange" },
  pink: { en: "Pink", fr: "Rose" },
  red: { en: "Red", fr: "Rouge" },
}

/** A `localeString` of the shared Studio schema with the languages that have a text. The content kit's builder refuses an empty language; here Spanish and German stay empty on purpose. */
const localeStringOf = ({ fr, en }: Named) => ({ _type: "localeString" as const, fr, en })

/** The `_id` of a colour: `color-black`, `color-red`. */
export const colorId = (key: ColorKey) => `color-${key}`

/** The French and English names of a colour, as the seed writes them. */
export const nameOf = (key: ColorKey): Named => NAMES[key]

/** The seed documents of the six colours, in the order of their keys. */
export function buildColors(): SeedDoc[] {
  return COLOR_KEYS.map((key) => ({ _id: colorId(key), _type: "color", key, name: localeStringOf(NAMES[key]) }))
}
