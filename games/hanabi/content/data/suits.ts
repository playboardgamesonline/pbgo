import { localeString } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"
import { SUIT_EXTENSION, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { ExtensionKey, SuitKey } from "../../apps/studio/schemaTypes/constants.ts"

type SuitSpec = {
  name: Localized
  /** The colour of the numbers printed on the owner's card faces (`_ASSETS/catalog/games/hanabi/cards`, `_EXPANSIONS`); none for the multicolor cards, whose numbers are a gradient */
  color?: string
}

// The hex codes are read from the owner's own card files, never picked: the fill of the number printed at the top of the five faces of each colour, the same on all five
// (white is the SVG's `white`, black its `black`). The multicolor numbers run from blue to green through red and yellow, so that colour has no single code.
// The names are the colours' common words in the four languages of the games.
const SPECS: Record<SuitKey, SuitSpec> = {
  white: { name: { fr: "Blanc", en: "White", es: "Blanco", de: "Weiß" }, color: "#FFFFFF" },
  red: { name: { fr: "Rouge", en: "Red", es: "Rojo", de: "Rot" }, color: "#E40137" },
  blue: { name: { fr: "Bleu", en: "Blue", es: "Azul", de: "Blau" }, color: "#1AABE3" },
  yellow: { name: { fr: "Jaune", en: "Yellow", es: "Amarillo", de: "Gelb" }, color: "#F9F06B" },
  green: { name: { fr: "Vert", en: "Green", es: "Verde", de: "Grün" }, color: "#28B886" },
  multi: { name: { fr: "Multicolore", en: "Multicolor", es: "Multicolor", de: "Mehrfarbig" } },
  black: { name: { fr: "Noir", en: "Black", es: "Negro", de: "Schwarz" }, color: "#000000" },
}

export const suitId = (key: SuitKey) => `suit-${key}`

export const extensionOf = (key: SuitKey): ExtensionKey => SUIT_EXTENSION[key]

/** The hex code of a colour, as its document holds it; `undefined` for the multicolor one. */
export const colorOf = (key: SuitKey): string | undefined => SPECS[key].color

/** The seven colours, in the order of the Studio's list: the five of the base game, then the two of the expansions. */
export function buildSuits(): SeedDoc[] {
  return SUIT_KEYS.map((key) => {
    const spec = SPECS[key]
    return {
      _id: suitId(key),
      _type: "suit",
      key,
      name: localeString(spec.name),
      extension: extensionOf(key),
      ...(spec.color ? { color: spec.color } : {}),
    }
  })
}
