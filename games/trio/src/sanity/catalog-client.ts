import "server-only"
import { type CardNumber, NUMBERS } from "@trio/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { type Locale, translate } from "@pbgo/core/lib/i18n"
import { isMissing, missing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, MISSING_CATALOG } from "../lib/catalog"
import { type Vocabulary, WORD_FIELDS } from "../lib/words"
import { getCatalog } from "./catalog"

const reported = new Set<string>()

/** One line in the server log per text Sanity does not have, once per language: the same report as core's `skinFor`. */
function reportMissing(slug: string, locale: Locale, catalog: ClientCatalog) {
  for (const text of Object.values(catalog.words).filter(isMissing)) {
    const id = `${slug}:${locale}:${text}`
    if (reported.has(id)) continue
    reported.add(id)
    console.error(`[missing] ${slug} (${locale}): ${text.slice("[missing: ".length, -1)} is not in Sanity`)
  }
}

const isNumber = (number: number | null | undefined): number is CardNumber => number != null && (NUMBERS as readonly number[]).includes(number)

/**
 * The catalog given to the board: the face of each number, the back of the cards and the words of the board, all of it from the game's Sanity project. A picture it does not have is `null` and a text reads `[missing: <key>]`, in the language asked, else
 * English, never another language. A card whose number is not one of the twelve is left out.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // The pictures are WebP files: the image CDN could convert them to another format by what the browser accepts, which a canvas that paints a picture must not depend on, so they are served as they are
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, cards } = await getCatalog(sanity)

    const faces = { ...MISSING_CATALOG.faces }
    for (const card of cards) if (isNumber(card.number)) faces[card.number] = url(card.image)

    const catalog: ClientCatalog = {
      faces,
      backUrl: url(game?.cardBack),
      words: Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary,
    }
    reportMissing(module.slug, locale, catalog)
    return catalog
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
