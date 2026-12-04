import { type CardNumber, NUMBERS } from "@trio/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in, so what is missing stays in sight instead of being
 * covered by a copy kept here. The game reads the published documents only: until the owner publishes the drafts of the seed, every picture is a stand-in and every word a marker.
 */
export type ClientCatalog = {
  /** The face of each number, the three copies of a number sharing it: the `image` of the Studio's `card-<n>`, `null` while it has none. The face prints the number, its colour and the numbers it is connected to, so the board draws nothing over it */
  faces: Record<CardNumber, string | null>
  /** The back of every card: `cardBack` of the `game` document */
  backUrl: string | null
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: Object.fromEntries(NUMBERS.map((number) => [number, null])) as Record<CardNumber, string | null>,
  backUrl: null,
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
