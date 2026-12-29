import "server-only"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { translate } from "@pbgo/core/lib/i18n"
import { missing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, type DiscSet, MISSING_CATALOG, SET_PICTURES } from "../lib/catalog"
import { SET_KEYS, type SetKey } from "../lib/sets"
import { type Vocabulary, WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY, type CatalogResult } from "./queries"

const isSetKey = (key: string | null): key is SetKey => (SET_KEYS as readonly (string | null)[]).includes(key)

/** The catalog given to the board, from the game's Sanity project, cached 60 s: the pictures of the discs and the mats and the words of the board in the language asked, else in English */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // Served as uploaded: a canvas that reads a picture must not depend on a format the image CDN picks by the browser
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, sets } = await sanity.fetch<CatalogResult>(CATALOG_QUERY, {}, { next: { revalidate: 60, tags: ["skull:catalog"] } })
    const bySet = { ...MISSING_CATALOG.sets }
    for (const { key, ...pictures } of sets) if (isSetKey(key)) bySet[key] = Object.fromEntries(SET_PICTURES.map((side) => [side, url(pictures[side])])) as DiscSet
    const words = Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary
    const absent = WORD_FIELDS.filter((field) => words[field] === missing(field))
    if (absent.length > 0) console.error(`[missing] ${module.slug} (${locale}): ${absent.join(", ")} not in Sanity`)
    return { sets: bySet, discUrl: url(game?.disc), motifUrl: url(game?.motif), words }
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
