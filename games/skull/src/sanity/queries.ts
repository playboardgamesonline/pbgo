import type { Localized } from "@pbgo/core/lib/i18n"
import type { SanityImageSource } from "@pbgo/core/sanity/image"
import { SET_PICTURES } from "../lib/catalog"
import { WORD_FIELDS, type WordField } from "../lib/words"

/** What the board reads from the game's Sanity project: the pictures of the six sets of discs, by their game key, the two pictures of the `game` document and the words of the "Board" tab of `texts` */
export const CATALOG_QUERY = `{
  "game": *[_id == "game"][0]{ disc, motif },
  "texts": *[_id == "texts"][0]{ ${WORD_FIELDS.join(", ")} },
  "sets": *[_type == "discSet"]{ key, ${SET_PICTURES.join(", ")} }
}`

type Picture = SanityImageSource | null

/** What `CATALOG_QUERY` answers (written by hand until the Studio's typegen makes it from the schema) */
export type CatalogResult = {
  game: { disc?: Picture; motif?: Picture } | null
  texts: Partial<Record<WordField, Localized>> | null
  sets: ({ key: string | null } & Partial<Record<(typeof SET_PICTURES)[number], Picture>>)[]
}
