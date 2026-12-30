import type { Localized } from "@pbgo/core/lib/i18n"
import type { SanityImageSource } from "@pbgo/core/sanity/image"
import { WORD_FIELDS, type WordField } from "../lib/words"

/** What the board reads from the game's Sanity project: the card of each level, the pieces of the number cards, the other cards of the box, and the words of the "Board" tab of `texts` */
export const CATALOG_QUERY = `{
  "game": *[_id == "game"][0]{ ground, digits, life, star, shuriken, cardBack },
  "texts": *[_id == "texts"][0]{ ${WORD_FIELDS.join(", ")} },
  "cards": *[_type == "level"]{ value, image }
}`

type Picture = SanityImageSource | null

/** What `CATALOG_QUERY` answers */
export type CatalogResult = {
  game: Partial<Record<"ground" | "digits" | "life" | "star" | "shuriken" | "cardBack", Picture>> | null
  texts: Partial<Record<WordField, Localized>> | null
  cards: { value: number | null; image: Picture }[]
}
