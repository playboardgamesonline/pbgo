import type { SeedDoc } from "@pbgo/content-kit"
import type { SpecialKey } from "../../apps/studio/schemaTypes/constants.ts"

// The card of each expansion (`specialCard`): Thor's Hammer and the Grumpy Goat, one card each, shuffled into the deck when a table chooses its expansion. Each is named by the publisher's rules sheet, in the languages it prints (the owner's files:
// `_EXPANSIONS/odin-thors-hammer/rules/ODIN_ThorCards.pdf`, English, French and German; `_EXPANSIONS/odin-grumpy-goat/ressources/ODIN_PromopackCards_AllLanguages.pdf`, which has no Spanish). A language the sheet does not print stays empty: the
// board shows the English.

/** A name in the languages its sheet prints. */
type Named = { en: string; fr: string; de: string }

/** The two cards, in the order of the engine's catalogue, each with the name its rules sheet gives it. */
export const SPECIAL_LIST: ({ id: SpecialKey } & Named)[] = [
  { id: "card-thor", en: "Thor’s Hammer", fr: "Le Marteau de Thor", de: "Thors Hammer" },
  { id: "card-goat", en: "Grumpy Goat", fr: "La chèvre ronchon", de: "Meckerziege" },
]

/** The seed documents of the two cards, with the fields in the order of the Studio form (the visual comes with the art). */
export function buildSpecials(): SeedDoc[] {
  return SPECIAL_LIST.map(({ id, en, fr, de }) => ({ _id: id, _type: "specialCard", key: id, name: { _type: "localeString", en, fr, de } }))
}

