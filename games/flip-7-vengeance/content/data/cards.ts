import type { SeedDoc } from "@pbgo/content-kit"
import { CATEGORIES, CATEGORY_KEYS, engineKeyOf, NAMED_CATEGORIES } from "../../apps/studio/schemaTypes/constants.ts"
import type { CategoryKey, KeyOf } from "../../apps/studio/schemaTypes/constants.ts"

/** A name with the languages that have a source: Spanish and German are left out, gaps for the Studio, and never a translation the seed cannot source. */
type Said = { fr: string; en: string }

type CardSpec = {
  /** Copies of the card in the box: 108 cards in all (89 plain numbers, 3 special numbers, 10 action cards, 6 modifiers; booklet pp. 2–3). */
  quantity: number
  /** Only the cards named by words have one (the special numbers and the action cards): the others are named by their figure, which is their key. */
  name?: Said
}

// A card holds no text of its own: what a card does is the engine's, and the rules are the publisher's PDFs linked in `settings`. A number or a
// modifier is the figure printed on it (a 7, a −4, the ÷2), which its key already says: it has no name. The eight cards named by words carry
// their names as the two booklets print them: English from the English rulebook (Ruleset Edition 1, pp. 2–3 and 8–10, the action cards as their
// faces print them, with no "!"), French from the French rulebook (`flip7_vengeance_regles_fr.pdf`, pages 3, 9 and 11–12 of the PDF). Spanish and
// German have no source: they stay empty, for the owner to fill in the Studio, and the board reads the English meanwhile.

/** The plain numbers: as many copies as their value, but six 7s and twelve 13s, since the Unlucky 7 and the Lucky 13 are the seventh 7 and the thirteenth 13 (p. 2). */
const numberSpec = (value: number): CardSpec => ({ quantity: value === 7 ? 6 : value === 13 ? 12 : value })

// The cards of each category, under the key the Studio lists (`schemaTypes/constants.ts`).
const SPECS: { [C in CategoryKey]: Record<KeyOf[C], CardSpec> } = {
  number: {
    "1": numberSpec(1),
    "2": numberSpec(2),
    "3": numberSpec(3),
    "4": numberSpec(4),
    "5": numberSpec(5),
    "6": numberSpec(6),
    "7": numberSpec(7),
    "8": numberSpec(8),
    "9": numberSpec(9),
    "10": numberSpec(10),
    "11": numberSpec(11),
    "12": numberSpec(12),
    "13": numberSpec(13),
  },
  special: {
    zero: { quantity: 1, name: { en: "The Zero", fr: "Le Zéro" } },
    "unlucky-7": { quantity: 1, name: { en: "Unlucky 7", fr: "7 Porte-malheur" } },
    "lucky-13": { quantity: 1, name: { en: "Lucky 13", fr: "13 Porte-bonheur" } },
  },
  action: {
    "just-one-more": { quantity: 2, name: { en: "Just One More", fr: "Juste une dernière" } },
    "flip-four": { quantity: 2, name: { en: "Flip Four", fr: "Quatre à la suite" } },
    swap: { quantity: 2, name: { en: "Swap", fr: "Échange" } },
    steal: { quantity: 2, name: { en: "Steal", fr: "Vol" } },
    discard: { quantity: 2, name: { en: "Discard", fr: "Défausse" } },
  },
  modifier: {
    "minus-2": { quantity: 1 },
    "minus-4": { quantity: 1 },
    "minus-6": { quantity: 1 },
    "minus-8": { quantity: 1 },
    "minus-10": { quantity: 1 },
    "divide-2": { quantity: 1 },
  },
}

/** A `localeString` of the shared Studio schema with the languages that have a source. The content kit's builder refuses an empty language; here Spanish and German stay empty on purpose. */
const localeStringOf = ({ fr, en }: Said) => ({ _type: "localeString" as const, fr, en })

const idOf = (category: CategoryKey, key: string) => `${category}-card-${key}`

/** The `_id` of a card: `number-card-7`, `special-card-lucky-13`, `action-card-steal`, `modifier-card-minus-4`. */
export const cardId = <C extends CategoryKey>(category: C, key: KeyOf[C]) => idOf(category, key)

/** A card of the game: its place in the Studio (category and key), its `_id` and the key the engine's catalogue gives it. */
export type CardRef = {
  category: CategoryKey
  key: string
  /** Place of the card in its category, from 0: the order of the booklet, which the engine's catalogue takes on. */
  order: number
  id: string
  engineKey: string
}

/** The 27 cards, category by category, in the order of the Studio lists. */
export const CARD_LIST: CardRef[] = CATEGORY_KEYS.flatMap((category) => {
  const choices: { value: string }[] = CATEGORIES[category].choices
  return choices.map(({ value }, order) => ({ category, key: value, order, id: idOf(category, value), engineKey: engineKeyOf(category, value) }))
})

/** The seed documents of the four categories of cards: 13 number cards, 3 special number cards, 5 action cards and 6 modifier cards. */
export function buildCards(): SeedDoc[] {
  return CARD_LIST.map(({ category, key, order, id }) => {
    const spec = (SPECS[category] as Record<string, CardSpec>)[key]
    if (!spec) throw new Error(`No spec for the ${category} card "${key}"`)
    if (NAMED_CATEGORIES.includes(category) !== Boolean(spec.name)) throw new Error(`The ${category} card "${key}" ${spec.name ? "has a name it cannot have" : "has no name"}`)
    // The key is absent, not undefined, when a card has no name: the seed writes the fields a document has and nothing else
    return {
      _id: id,
      _type: CATEGORIES[category].type,
      key,
      order,
      ...(spec.name ? { name: localeStringOf(spec.name) } : {}),
      quantity: spec.quantity,
    }
  })
}
