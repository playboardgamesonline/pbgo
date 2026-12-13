import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"
import { CATEGORIES, CATEGORY_KEYS, engineKeyOf } from "../../apps/studio/schemaTypes/constants.ts"
import type { CategoryKey, KeyOf } from "../../apps/studio/schemaTypes/constants.ts"

type CardSpec = {
  /** Copies of the card in the box: 94 cards in all (79 numbers, 9 action cards, 6 score modifiers). */
  copies: number
  /** Only the action cards have one: the other cards are named by their figure, which is their key, so there is nothing to translate. */
  name?: Localized
  /** Only the action cards have one: what the card does, in the booklet's words, told above the hand while the card is looked at (the kit's card hint). */
  effect?: Localized
}

// What a card does is the engine's, and the full rules are the publisher's PDFs linked in `settings`. A number or a modifier is the figure printed
// on it (a 7, a +4, the x2), which its key already says: it has no name and no effect to tell. The three action cards, named by words, carry their
// English names in every language, as printed on the cards, for the owner to translate in the Studio, and their effect in the four languages (the
// English after the booklet, the others DRAFTS for the owner to read), which the board tells above the hand while the card is looked at.

const same = (text: string): Localized => ({ fr: text, en: text, es: text, de: text })

const numberSpec = (value: number): CardSpec => ({ copies: Math.max(value, 1) })

// The cards of each category, under the key the Studio lists (`schemaTypes/constants.ts`).
const SPECS: { [C in CategoryKey]: Record<KeyOf[C], CardSpec> } = {
  number: {
    "0": numberSpec(0),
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
  },
  action: {
    freeze: {
      copies: 3,
      name: same("Freeze"),
      effect: {
        en: "The player who gets it banks the points of their line and is out of the round.",
        fr: "Le joueur qui la reçoit encaisse les points de sa ligne et sort de la manche.",
        es: "El jugador que la recibe se anota los puntos de su línea y sale de la ronda.",
        de: "Wer sie bekommt, schreibt die Punkte seiner Reihe gut und scheidet aus der Runde aus.",
      },
    },
    "flip-three": {
      copies: 3,
      name: same("Flip Three"),
      effect: {
        en: "The player who gets it turns over the next three cards, one at a time, and stops if they bust or make a Flip 7.",
        fr: "Le joueur qui la reçoit retourne les trois cartes suivantes, une à une, et s’arrête s’il saute ou fait un Flip 7.",
        es: "El jugador que la recibe da la vuelta a las tres cartas siguientes, una a una, y para si se pasa o hace un Flip 7.",
        de: "Wer sie bekommt, deckt die nächsten drei Karten nacheinander auf und hört auf, wenn er ausscheidet oder einen Flip 7 schafft.",
      },
    },
    "second-chance": {
      copies: 3,
      name: same("Second Chance"),
      effect: {
        en: "Keep it: if you turn over a number you already have, both cards are discarded and you do not bust. You hold one at most.",
        fr: "Gardez-la : si vous retournez un numéro que vous avez déjà, les deux cartes sont défaussées et vous ne sautez pas. Une seule à la fois.",
        es: "Guárdala: si sacas un número que ya tienes, ambas cartas se descartan y no te pasas. Solo puedes tener una.",
        de: "Behalte sie: Deckst du eine Zahl auf, die du schon hast, werden beide Karten abgeworfen und du scheidest nicht aus. Du hast höchstens eine.",
      },
    },
  },
  modifier: {
    "plus-2": { copies: 1 },
    "plus-4": { copies: 1 },
    "plus-6": { copies: 1 },
    "plus-8": { copies: 1 },
    "plus-10": { copies: 1 },
    "times-2": { copies: 1 },
  },
}

const idOf = (category: CategoryKey, key: string) => `${category}-card-${key}`

/** The `_id` of a card: `number-card-7`, `action-card-freeze`, `modifier-card-plus-4`. */
export const cardId = <C extends CategoryKey>(category: C, key: KeyOf[C]) => idOf(category, key)

/** A card of the game: its place in the Studio (category and key), its `_id` and the key the engine catalogue gives it. */
export type CardRef = {
  category: CategoryKey
  key: string
  /** Place of the card in its category, from 0: the order of the engine catalogue (`parity/engine.test.ts` checks it). */
  order: number
  id: string
  engineKey: string
}

/** The 22 cards, category by category, in the order of the Studio lists. */
export const CARD_LIST: CardRef[] = CATEGORY_KEYS.flatMap((category) => {
  const choices: { value: string }[] = CATEGORIES[category].choices
  return choices.map(({ value }, order) => ({ category, key: value, order, id: idOf(category, value), engineKey: engineKeyOf(category, value) }))
})

/** The seed documents of the three categories of cards: 13 number cards, 3 action cards and 6 modifier cards. */
export function buildCards(): SeedDoc[] {
  return CARD_LIST.map(({ category, key, order, id }) => {
    const spec = (SPECS[category] as Record<string, CardSpec>)[key]
    if (!spec) throw new Error(`No spec for the ${category} card "${key}"`)
    // The key is absent, not undefined, when a card has no name: the seed writes the fields a document has and nothing else
    return {
      _id: id,
      _type: CATEGORIES[category].type,
      key,
      order,
      ...(spec.name ? { name: localeString(spec.name) } : {}),
      ...(spec.effect ? { effect: localeText(spec.effect) } : {}),
      copies: spec.copies,
    }
  })
}
