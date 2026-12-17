import type { Localized } from "@pbgo/core/lib/i18n"
import { WORD_FIELDS } from "../lib/words"

/**
 * What the board reads from the game's Sanity project: the backs of the cards and of the Mission cards, the face of each of the 56 cards (by the English game key of its `card` document, which is the key of the
 * engine, `n-17` or `joker`), the Pili (one chili, `piliCounter`), the face, the name and the effect of each of the 36 Mission cards (by the game key of its `mission` document, `forehead-2`), and the words of the "Board" tab of `texts`
 * (`WORD_FIELDS`). The documents are the Studio's (`apps/studio/schemaTypes`), seeded by `content/`; a picture or a word that is not published yet reads as a stand-in or `[missing: <key>]`.
 */
export const CATALOG_QUERY = `{
  "game": *[_id == "game"][0]{ cardBack, missionBack, piliCounter },
  "texts": *[_id == "texts"][0]{ ${WORD_FIELDS.join(", ")} },
  "cards": *[_type == "card"]{ key, image },
  "missions": *[_type == "mission"]{ key, name, effect, image }
}`

/** A picture as Sanity holds it, which `fixedUrlFor` turns into an address */
type Picture = { asset?: { _ref: string } } | null

/** A text in every language Sanity has it in, which `translate` reads in the language asked */
type Translated = Localized

/** What `CATALOG_QUERY` answers (written by hand until the Studio's typegen makes it from the schema) */
export type CatalogResult = {
  game: { cardBack?: Picture; missionBack?: Picture; piliCounter?: Picture } | null
  texts: Partial<Record<(typeof WORD_FIELDS)[number], Translated>> | null
  cards: { key: string | null; image?: Picture }[]
  missions: { key: string | null; name?: Translated; effect?: Translated; image?: Picture }[]
}
