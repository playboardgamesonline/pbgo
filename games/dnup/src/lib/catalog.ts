import { CARDS, type CardKey } from "@dnup/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** The keys of the 36 faces of the engine's catalogue, in its order: the keys of the `card` documents of Sanity, which the owner's files are named after */
export const CARD_KEYS = Object.keys(CARDS) as CardKey[]

/** The four actions of a turn, in the order of the rulebook, which letters them A to D (p. 1): play a set, add 1 card to a set, take a set, rotate the hand */
export const ACTIONS = ["play", "add", "take", "rotate"] as const
export type ActionKey = (typeof ACTIONS)[number]

/** The field of the `game` document that holds the pictogram of each action (the Studio's Actions tab) */
export const ACTION_FIELDS: Readonly<Record<ActionKey, "actionPlay" | "actionAdd" | "actionTake" | "actionRotate">> = { play: "actionPlay", add: "actionAdd", take: "actionTake", rotate: "actionRotate" }

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in that says which one, so what is missing stays in sight
 * instead of being covered by a copy kept here. The game reads what is published: a draft is not there yet.
 */
export type ClientCatalog = {
  /** The face of each card, by its key in the engine's catalogue (`2-4`, `3-4-d4`, `1-5-star`): the `image` of its `card` document, an SVG drawn as the card sheet draws it (its top value at the top), `null` while it has none */
  faces: Record<CardKey, string | null>
  /** The back of every card: `cardBack` of the `game` document */
  backUrl: string | null
  /** The mat laid in the middle of the table: `mat` of the `game` document (the owner's `brand/background.webp`) */
  matUrl: string | null
  /** The pictogram of each action, A to D: `actionPlay`, `actionAdd`, `actionTake` and `actionRotate` of the `game` document */
  actions: Record<ActionKey, string | null>
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: Object.fromEntries(CARD_KEYS.map((key) => [key, null])) as Record<CardKey, string | null>,
  backUrl: null,
  matUrl: null,
  actions: { play: null, add: null, take: null, rotate: null },
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
