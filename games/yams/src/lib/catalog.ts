import type { Category } from "@yams/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** What the board shows from Sanity: the words of the board, no text in the code. A text Sanity does not have reads `[missing: <key>]`, so what is missing stays in sight. The dice are the kit's, drawn with their pips */
export type ClientCatalog = {
  /** The motif of the table, `tableMotif` of the `game` document: dice pips in rows. `null` while it has none, and the table is bare */
  motifUrl: string | null
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker. */
export const MISSING_CATALOG: ClientCatalog = {
  motifUrl: null,
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}

/** The name of a box of the sheet in the language of the words */
export const boxName = (words: Vocabulary, category: Category) => words[category]
