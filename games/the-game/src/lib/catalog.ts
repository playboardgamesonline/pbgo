import type { Way } from "@the-game/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** What the board shows from the game's Sanity project. A picture it does not have is `null` and shows its key; a word it does not have reads `[missing: <key>]` */
export type ClientCatalog = {
  /** By the number of the card */
  faces: Record<number, string | null>
  starts: Record<Way, string | null>
  back: string | null
  /** The back, for the line of the turn */
  smallBack: string | null
  /** One repeat of the pattern of the cloth */
  motif: string | null
  words: Vocabulary
}

/** The catalog when Sanity has not answered */
export const MISSING_CATALOG: ClientCatalog = {
  faces: {},
  starts: { up: null, down: null },
  back: null,
  smallBack: null,
  motif: null,
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
