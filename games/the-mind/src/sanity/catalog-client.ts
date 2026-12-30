import "server-only"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { translate } from "@pbgo/core/lib/i18n"
import { missing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, MISSING_CATALOG } from "../lib/catalog"
import { type Vocabulary, WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY, type CatalogResult } from "./queries"

/** Pixels across a card shown as a small picture beside a line of text */
const SMALL = 96

/** The catalog given to the board, from the game's Sanity project, cached 60 s: the pictures of the cards, and the words of the board in the language asked, else in English. The game reads what is published: a draft is not there yet */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // Served as uploaded: a canvas that reads a picture must not depend on a format the image CDN picks by the browser
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  const small = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).width(SMALL).url() : null)
  try {
    const { game, texts, cards } = await sanity.fetch<CatalogResult>(CATALOG_QUERY, {}, { next: { revalidate: 60, tags: ["the-mind:catalog"] } })
    const words = Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary
    const absent = WORD_FIELDS.filter((field) => words[field] === missing(field))
    if (absent.length > 0) console.error(`[missing] ${module.slug} (${locale}): ${absent.join(", ")} not in Sanity`)
    return {
      levels: Object.fromEntries(cards.flatMap(({ value, image }) => (value === null ? [] : [[value, url(image)]]))),
      ground: url(game?.ground),
      digits: url(game?.digits),
      life: url(game?.life),
      star: url(game?.star),
      smallStar: small(game?.star),
      shuriken: url(game?.shuriken),
      back: url(game?.cardBack),
      smallBack: small(game?.cardBack),
      words,
    }
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
