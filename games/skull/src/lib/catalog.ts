import { missing } from "@pbgo/core/lib/missing"
import { SET_KEYS, type SetKey } from "./sets"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** The five pictures of a player's set: the back, the flower and the skull of the discs, and the two sides of the mat */
export const SET_PICTURES = ["back", "flower", "skull", "mat", "matFlower"] as const
export type DiscSet = Record<(typeof SET_PICTURES)[number], string | null>

/** What the board shows from Sanity. A picture it does not have is `null` and the table draws a stand-in; a word it does not have reads `[missing: <key>]` */
export type ClientCatalog = {
  sets: Record<SetKey, DiscSet>
  /** The small disc beside the number of the round */
  discUrl: string | null
  /** One repeat of the pattern of the cloth */
  motifUrl: string | null
  words: Vocabulary
}

const EMPTY: DiscSet = { back: null, flower: null, skull: null, mat: null, matFlower: null }

/** The catalog when Sanity has not answered */
export const MISSING_CATALOG: ClientCatalog = {
  sets: Object.fromEntries(SET_KEYS.map((key) => [key, EMPTY])) as ClientCatalog["sets"],
  discUrl: null,
  motifUrl: null,
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
