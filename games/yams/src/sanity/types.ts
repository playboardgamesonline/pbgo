import type { WordField } from "../lib/words"

/** A localised word as Sanity keeps it */
type LocaleString = { _type?: "localeString"; fr?: string; en?: string; es?: string; de?: string } | null

/** What `CATALOG_QUERY` gives back (written by hand: the query is small) */
export type CATALOG_QUERY_RESULT = {
  texts: Partial<Record<WordField, LocaleString>> | null
}
