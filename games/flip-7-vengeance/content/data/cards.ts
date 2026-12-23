import { localeString, localeText } from "@pbgo/content-kit"
import type { LanguageId, SeedDoc } from "@pbgo/content-kit"
import { CATEGORIES, CATEGORY_KEYS, engineKeyOf, NAMED_CATEGORIES } from "../../apps/studio/schemaTypes/constants.ts"
import type { CategoryKey, KeyOf } from "../../apps/studio/schemaTypes/constants.ts"

/** A name or an effect, in the four languages */
type Said = Record<LanguageId, string>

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
// faces print them, with no "!"), French from the French rulebook (`flip7_vengeance_regles_fr.pdf`, pages 3, 9 and 11–12 of the PDF), German
// from the booklet of the KOSMOS edition ("Flip 7: Voll Fies!", item 687595), which keeps several names in English and calls the Swap "Switch" and the
// Discard "Burn". Spanish: "Cambio", "Robo" and "Descarte" are the names of the Mercurio edition ("Flip 7: ¡Venganza!") as its publisher presents it;
// no source was found for the five others, written here for the owner to check against the box. The effects follow the rules spec
// (`docs/games/flip-7-vengeance/rules.md`, after the English booklet, pp. 8–10) in the words of each booklet, drafts for the owner to read.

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
    zero: {
      quantity: 1,
      name: { en: "The Zero", fr: "Le Zéro", es: "El Cero", de: "Die Null" },
      effect: {
        en: "Worth 0. Whoever holds it must hit on every turn and scores zero unless they make a Flip 7.",
        fr: "Vaut 0. Son détenteur doit tirer à chaque tour et marque zéro, sauf s’il fait un Flip 7.",
        es: "Vale 0. Quien la tiene debe pedir carta en cada turno y no puntúa nada, salvo que logre un Flip 7.",
        de: "Zählt 0. Wer sie hat, muss in jedem Zug noch eine nehmen und bekommt insgesamt null Punkte, außer bei einem Flip 7.",
      },
    },
    "unlucky-7": {
      quantity: 1,
      name: { en: "Unlucky 7", fr: "7 Porte-malheur", es: "7 de la mala suerte", de: "Unlucky 7" },
      effect: {
        en: "Worth 7. Whoever gets it discards every other Number and Modifier card of their line, and does not bust on it.",
        fr: "Vaut 7. Celui qui la reçoit défausse toutes les autres cartes Numéro et Malus de sa ligne, et ne saute pas à cause d’elle.",
        es: "Vale 7. Quien la recibe descarta todas las demás cartas de Número y Modificador de su fila, y no queda fuera por ella.",
        de: "Zählt 7. Wer sie bekommt, legt alle anderen Zahlen- und Maluskarten der eigenen Reihe ab und verzockt sich nicht mit ihr.",
      },
    },
    "lucky-13": {
      quantity: 1,
      name: { en: "Lucky 13", fr: "13 Porte-bonheur", es: "13 de la suerte", de: "Lucky 13" },
      effect: {
        en: "Worth 13. Its holder may have one other 13 without busting.",
        fr: "Vaut 13. Son détenteur peut avoir un autre 13 sans sauter.",
        es: "Vale 13. Quien la tiene puede tener otro 13 sin quedar fuera.",
        de: "Zählt 13. Wer sie hat, darf eine weitere 13 haben, ohne sich zu verzocken.",
      },
    },
  },
  action: {
    "just-one-more": {
      quantity: 2,
      name: { en: "Just One More", fr: "Juste une dernière", es: "Solo una más", de: "Just 1 More & Freeze" },
      effect: {
        en: "A player takes the next card, then stays.",
        fr: "Un joueur prend la carte suivante, puis s’arrête.",
        es: "Un jugador toma la siguiente carta y luego se planta.",
        de: "Eine Person nimmt sofort eine Karte und steigt danach aus.",
      },
    },
    "flip-four": {
      quantity: 2,
      name: { en: "Flip Four", fr: "Quatre à la suite", es: "Cuatro seguidas", de: "Flip Four" },
      effect: {
        en: "A player takes the next four cards, one at a time.",
        fr: "Un joueur prend les quatre cartes suivantes, une à une.",
        es: "Un jugador toma las cuatro cartas siguientes, de una en una.",
        de: "Eine Person nimmt die nächsten vier Karten, einzeln nacheinander.",
      },
    },
    swap: {
      quantity: 2,
      name: { en: "Swap", fr: "Échange", es: "Cambio", de: "Switch" },
      effect: {
        en: "Two face-up cards of two different lines change places.",
        fr: "Deux cartes visibles de deux lignes différentes échangent leur place.",
        es: "Dos cartas boca arriba de dos filas distintas cambian de sitio.",
        de: "Zwei ausliegende Karten aus zwei verschiedenen Reihen tauschen ihren Platz.",
      },
    },
    steal: {
      quantity: 2,
      name: { en: "Steal", fr: "Vol", es: "Robo", de: "Steal" },
      // The second sentence says what no picture shows: the Steal may be given away, by a press on a name (the board lights the cards to take)
      effect: {
        en: "Take a face-up card from another player’s line into your own. Or press a player’s name to give them the Steal: they take a card instead.",
        fr: "Prends une carte visible de la ligne d’un autre joueur et mets-la dans la tienne. Ou clique sur le nom d’un joueur pour lui donner le Vol : c’est lui qui prend une carte.",
        es: "Toma una carta boca arriba de la fila de otro jugador y ponla en la tuya. O pulsa el nombre de un jugador para darle el Robo: será él quien tome una carta.",
        de: "Klau eine ausliegende Karte einer anderen Person und leg sie in deine Reihe. Oder drück auf einen Namen, um den Steal abzugeben: Dann klaut diese Person eine Karte.",
      },
    },
    discard: {
      quantity: 2,
      name: { en: "Discard", fr: "Défausse", es: "Descarte", de: "Burn" },
      effect: {
        en: "A player discards one card of their line, chosen by the player who flipped the Discard.",
        fr: "Un joueur défausse une carte de sa ligne, choisie par celui qui a retourné la Défausse.",
        es: "Un jugador descarta una carta de su fila, elegida por quien volteó el Descarte.",
        de: "Eine Person legt eine Karte ihrer Reihe ab. Welche, entscheidet, wer den Burn aufgedeckt hat.",
      },
    },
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
      ...(spec.name ? { name: localeString(spec.name) } : {}),
      ...(spec.effect ? { effect: localeText(spec.effect) } : {}),
      quantity: spec.quantity,
    }
  })
}
