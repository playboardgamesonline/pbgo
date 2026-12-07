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

/**
 * The colour of each color, read on the rulebook (`rules.pdf` rendered by PDFKit at six times its size, where its fills are flat): the disc of the color printed in its text, pink p. 4 (the "9") and p. 9 (the "1"),
 * blue p. 5 (the "3"), green and yellow p. 4. The board paints a card of the color with it while its picture is missing.
 */
const HEX: Record<ColorKey, string> = {
  pink: "#d982b0",
  blue: "#3d8aca",
  green: "#81be76",
  yellow: "#d8b155",
}

/** The colour of a color, as the seed writes it. */
export const colorHexOf = (key: ColorKey): string => HEX[key]

/** The `_id` of a color: `color-pink`, `color-yellow`. */
export const colorId = (key: ColorKey) => `color-${key}`

/** The name of a color, as the seed writes it. */
export const colorNameOf = (key: ColorKey): Word => NAMES[key]

/**
 * The seed documents of the four colors, in the order of the rulebook (p. 3), with their colour. The content kit's builder refuses an empty language, so a name is written by hand, without its Spanish and German.
 * The symbol of a color is its pictogram, which comes with the art; which suit is trump is the engine's.
 */
export function buildColors(): SeedDoc[] {
  return COLOR_KEYS.map((key) => ({ _id: colorId(key), _type: "color", key, name: { _type: "localeString", en: NAMES[key].en, fr: NAMES[key].fr }, color: HEX[key] }))
}
