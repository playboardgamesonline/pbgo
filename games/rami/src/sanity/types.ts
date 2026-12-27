import type { SanityImageSource } from "@pbgo/core/sanity/image"
import type { WordField } from "../lib/words"

/** A localised word as Sanity keeps it */
type LocaleString = { _type?: "localeString"; fr?: string; en?: string; es?: string; de?: string } | null

/** What `CATALOG_QUERY` gives back (written by hand: the query is small and reads three shapes) */
export type CATALOG_QUERY_RESULT = {
  game: { cardBack?: SanityImageSource | null; tableMotif?: SanityImageSource | null; jokerBlack?: SanityImageSource | null; jokerRed?: SanityImageSource | null } | null
  texts: Partial<Record<WordField, LocaleString>> | null
  cards: { suit: string | null; rank: number | null; image?: SanityImageSource | null }[]
}
