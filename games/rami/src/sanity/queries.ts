import { WORD_FIELDS } from "../lib/words"

/** What the board reads from the game's Sanity project: the back of the cards, the two jokers, the face of each of the 52 cards (by its suit and its rank) and the words of the Board tab of `texts` (`WORD_FIELDS`). */
export const CATALOG_QUERY = `{
  "game": *[_id == "game"][0]{ cardBack, tableMotif, jokerBlack, jokerRed },
  "texts": *[_id == "texts"][0]{ ${WORD_FIELDS.join(", ")} },
  "cards": *[_type == "card"]{ suit, rank, image }
}`
