import type { Localized } from "@pbgo/core/lib/i18n"
import type { SanityImageSource } from "@pbgo/core/sanity/image"
import { WORD_FIELDS, type WordField } from "../lib/words"

/** What the board reads from the game's Sanity project: the picture of each card, of the two start cards, of the back and of the cloth, and the words of the "Board" tab of `texts` */
export const CATALOG_QUERY = `{
  "game": *[_id == "game"][0]{ startUp, startDown, cardBack, motif },
  "texts": *[_id == "texts"][0]{ ${WORD_FIELDS.join(", ")} },
  "cards": *[_type == "card"]{ value, image }
}`

type Picture = SanityImageSource | null

/** What `CATALOG_QUERY` answers */
export type CatalogResult = {
  game: Partial<Record<"startUp" | "startDown" | "cardBack" | "motif", Picture>> | null
  texts: Partial<Record<WordField, Localized>> | null
  cards: { value: number | null; image: Picture }[]
}
