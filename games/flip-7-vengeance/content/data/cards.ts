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
  /** The cards named by words have one too: what the card does, told above the hand while the card is looked at (the kit's card hint). */
  effect?: Said
}

// A card holds no text of its own: what a card does is the engine's, and the rules are the publisher's PDFs linked in `settings`. A number or a
// modifier is the figure printed on it (a 7, a −4, the ÷2), which its key already says: it has no name. The eight cards named by words carry
// their names as the two booklets print them: English from the English rulebook (Ruleset Edition 1, pp. 2–3 and 8–10, the action cards as their
// faces print them, with no "!"), French from the French rulebook (`flip7_vengeance_regles_fr.pdf`, pages 3, 9 and 11–12 of the PDF). Spanish and
// German have no source: they stay empty, for the owner to fill in the Studio, and the board reads the English meanwhile. Their effects follow the
// rules spec (`docs/games/flip-7-vengeance/rules.md`, after the English booklet, pp. 8–10), the French a DRAFT for the owner to read.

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
    zero: { quantity: 1, name: { en: "The Zero", fr: "Le Zéro" }, effect: { en: "Worth 0. Whoever holds it must hit on every turn and scores zero unless they make a Flip 7.", fr: "Vaut 0. Son détenteur doit tirer à chaque tour et marque zéro, sauf s’il fait un Flip 7." } },
    "unlucky-7": { quantity: 1, name: { en: "Unlucky 7", fr: "7 Porte-malheur" }, effect: { en: "Worth 7. Whoever gets it discards every other Number and Modifier card of their line, and does not bust on it.", fr: "Vaut 7. Celui qui la reçoit défausse toutes les autres cartes Numéro et Modificateur de sa ligne, et ne saute pas à cause d’elle." } },
    "lucky-13": { quantity: 1, name: { en: "Lucky 13", fr: "13 Porte-bonheur" }, effect: { en: "Worth 13. Its holder may have one other 13 without busting.", fr: "Vaut 13. Son détenteur peut avoir un autre 13 sans sauter." } },
  },
  action: {
    "just-one-more": { quantity: 2, name: { en: "Just One More", fr: "Juste une dernière" }, effect: { en: "A player takes the next card, then stays.", fr: "Un joueur prend la carte suivante, puis s’arrête." } },
    "flip-four": { quantity: 2, name: { en: "Flip Four", fr: "Quatre à la suite" }, effect: { en: "A player takes the next four cards, one at a time.", fr: "Un joueur prend les quatre cartes suivantes, une à une." } },
    swap: { quantity: 2, name: { en: "Swap", fr: "Échange" }, effect: { en: "Two face-up cards of two different lines change places.", fr: "Deux cartes visibles de deux lignes différentes échangent leur place." } },
    steal: { quantity: 2, name: { en: "Steal", fr: "Vol" }, effect: { en: "A player takes a face-up card from another player’s line into their own.", fr: "Un joueur prend une carte visible de la ligne d’un autre joueur et la met dans la sienne." } },
    discard: { quantity: 2, name: { en: "Discard", fr: "Défausse" }, effect: { en: "A player discards one card of their line, chosen by the player who flipped the Discard.", fr: "Un joueur défausse une carte de sa ligne, choisie par celui qui a retourné la Défausse." } },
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
    if (NAMED_CATEGORIES.includes(category) !== Boolean(spec.effect)) throw new Error(`The ${category} card "${key}" ${spec.effect ? "has an effect it cannot have" : "has no effect"}`)
    if (NAMED_CATEGORIES.includes(category) !== Boolean(spec.name)) throw new Error(`The ${category} card "${key}" ${spec.name ? "has a name it cannot have" : "has no name"}`)
    // The key is absent, not undefined, when a card has no name: the seed writes the fields a document has and nothing else
    return {
      _id: id,
      _type: CATEGORIES[category].type,
      key,
      order,
      ...(spec.name ? { name: localeStringOf(spec.name) } : {}),
      ...(spec.effect ? { effect: { _type: "localeText" as const, fr: spec.effect.fr, en: spec.effect.en } } : {}),
      quantity: spec.quantity,
    }
  })
}
