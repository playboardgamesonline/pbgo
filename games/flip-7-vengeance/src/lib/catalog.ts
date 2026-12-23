import { CARDS, type CardKey } from "@flip-7-vengeance/engine"
import type { Locale } from "@pbgo/core/lib/i18n"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** The cards of the engine's catalogue that are named by words: the Special Number cards and the Action cards (a number or a modifier is named by the figure printed on it, which the catalogue holds). */
export const NAMED_KEYS = (Object.keys(CARDS) as CardKey[]).filter((key) => CARDS[key].kind === "special" || CARDS[key].kind === "action")

/** The categories of the Studio, one list each, whose cards are read by key */
export type CardCategory = "numberCard" | "specialCard" | "actionCard" | "modifierCard"

/** The key a card of the Studio has in the engine's catalogue: the Studio lists a number under its figure and the engine calls it `number-<figure>`; the other kinds keep their key. */
export const engineKeyOf = (type: CardCategory, key: string) => (type === "numberCard" ? `number-${key}` : key)

/** The face of a card in the language of the player: the French edition's in French, the English edition's in every other language, and the one there is while the other is missing. */
export const faceFor = <T>({ image, imageEn }: { image: T; imageEn: T }, locale: Locale): T => (locale === "fr" ? (image ?? imageEn) : (imageEn ?? image))

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a
 * stand-in, so what is missing stays in sight instead of being covered by a copy kept here.
 */
export type ClientCatalog = {
  /** The picture of each card, by its key in the engine's catalogue (`number-7`, `lucky-13`, `steal`, `minus-4`): the French face in French (`image` of its document in Sanity), the English one in every other language (`imageEn`), `null` while it has neither */
  faces: Record<string, string | null>
  /** The name of each card named by words (the Special Number cards and the Action cards), in the language asked */
  names: Record<string, string>
  /** What each card named by words does, in the language asked: told above the hand while the card is looked at (the kit's card hint) */
  effects: Record<string, string>
  /** The back of every card: `cardBack` of the `game` document */
  backUrl: string | null
  /** The BUST! stamp that lies on the line of a player who busts: `bust` of the `game` document, `null` while it has none (nothing is drawn then: the plate says it already) */
  bustUrl: string | null
  /** The "+15 point bonus" badge that lies by the line of a player who makes a Flip 7: `bonus` of the `game` document, `null` while it has none */
  bonusUrl: string | null
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: Object.fromEntries(Object.keys(CARDS).map((key) => [key, null])),
  names: Object.fromEntries(NAMED_KEYS.map((key) => [key, missing(`cards.${key}`)])),
  effects: Object.fromEntries(NAMED_KEYS.map((key) => [key, missing(`cards.${key}.effect`)])),
  backUrl: null,
  bustUrl: null,
  bonusUrl: null,
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
