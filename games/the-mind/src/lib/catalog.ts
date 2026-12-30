import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** What the board shows from the game's Sanity project. A picture it does not have is `null` and shows its key; a word it does not have reads `[missing: <key>]` */
export type ClientCatalog = {
  /** The cards of the levels, by number */
  levels: Record<number, string | null>
  /** The two pieces a number card is put together from: its ground, and the sheet of the digits */
  ground: string | null
  digits: string | null
  life: string | null
  star: string | null
  /** The star, for a moment of information */
  smallStar: string | null
  /** The throwing star of its card, cut out, for the button that asks for one */
  shuriken: string | null
  back: string | null
  /** The back, for the line of the level */
  smallBack: string | null
  words: Vocabulary
}

/** The catalog when Sanity has not answered */
export const MISSING_CATALOG: ClientCatalog = {
  levels: {},
  ground: null,
  digits: null,
  life: null,
  star: null,
  smallStar: null,
  shuriken: null,
  back: null,
  smallBack: null,
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
