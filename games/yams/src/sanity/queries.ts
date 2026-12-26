import { WORD_FIELDS } from "../lib/words"

/** What the board reads from the game's Sanity project: the words of the Board tab of `texts` (`WORD_FIELDS`). */
export const CATALOG_QUERY = `{
  "texts": *[_id == "texts"][0]{ ${WORD_FIELDS.join(", ")} }
}`
