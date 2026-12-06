import type { SeedDoc } from "@pbgo/content-kit"
import { COLOR_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { ColorKey } from "../../apps/studio/schemaTypes/constants.ts"

/**
 * The name of a color, a word of the game: English as the rulebook prints it (p. 3), with a French DRAFT the content agent wrote for the owner to read, since the owner's material has no French rulebook. Spanish
 * and German have no source and stay empty on purpose, gaps for the Studio, and the board shows the English meanwhile.
 */
export type Word = { en: string; fr: string }

const NAMES: Record<ColorKey, Word> = {
  pink: { en: "Pink", fr: "Rose" },
  blue: { en: "Blue", fr: "Bleu" },
  green: { en: "Green", fr: "Vert" },
  yellow: { en: "Yellow", fr: "Jaune" },
}

/** The `_id` of a color: `color-pink`, `color-yellow`. */
export const colorId = (key: ColorKey) => `color-${key}`

/** The name of a color, as the seed writes it. */
export const colorNameOf = (key: ColorKey): Word => NAMES[key]

/**
 * The seed documents of the four colors, in the order of the rulebook (p. 3). The content kit's builder refuses an empty language, so a name is written by hand, without its Spanish and German. The symbol of a
 * color is its pictogram, which comes with the art; which suit is trump is the engine's.
 */
export function buildColors(): SeedDoc[] {
  return COLOR_KEYS.map((key) => ({ _id: colorId(key), _type: "color", key, name: { _type: "localeString", en: NAMES[key].en, fr: NAMES[key].fr } }))
}
