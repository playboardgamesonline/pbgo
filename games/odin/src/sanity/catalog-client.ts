import "server-only"
import { CATALOGUE, type CardKey, COLORS, type ColorKey, SPECIALS, type SpecialKey } from "@odin/engine"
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
  for (const text of [...Object.values(catalog.words), ...Object.values(catalog.colors), ...Object.values(catalog.specials)].filter(isMissing)) {
    const id = `${slug}:${locale}:${text}`
    if (reported.has(id)) continue
    reported.add(id)
    console.error(`[missing] ${slug} (${locale}): ${text.slice("[missing: ".length, -1)} is not in Sanity`)
  }
}

const isCardKey = (key: string | null): key is CardKey => key !== null && (CATALOGUE as readonly string[]).includes(key)
const isSpecialKey = (key: string | null): key is SpecialKey => key !== null && (SPECIALS as readonly string[]).includes(key)
const isColorKey = (key: string | null): key is ColorKey => key !== null && (COLORS as readonly string[]).includes(key)

/**
 * The catalog given to the board: the face of each card, the back of the cards, the mat of the table, the names of the colours and the words of the board, all of it from the game's Sanity project. A picture it does not have is `null` and a text reads
 * `[missing: <key>]`, in the language asked, else English, never another language.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // The pictures are WebP files: the image CDN could convert them to another format by what the browser accepts, which a canvas that reads a picture must not depend on, so they are served as they are
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, colors, cards, specials } = await getCatalog(sanity)

    const faces = { ...MISSING_CATALOG.faces }
    for (const card of cards) if (isCardKey(card.key)) faces[card.key] = url(card.image)
    const specialNames = { ...MISSING_CATALOG.specials }
    for (const card of specials ?? []) {
      if (!isSpecialKey(card.key)) continue
      faces[card.key] = url(card.image)
      specialNames[card.key] = translate(card.name, locale)?.trim() || specialNames[card.key]
    }

    const names = { ...MISSING_CATALOG.colors }
    for (const color of colors) if (isColorKey(color.key)) names[color.key] = translate(color.name, locale)?.trim() || names[color.key]

    const catalog: ClientCatalog = {
      faces,
      backUrl: url(game?.cardBack),
      matUrl: url(game?.mat),
      colors: names,
      specials: specialNames,
      words: Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary,
    }
    reportMissing(module.slug, locale, catalog)
    return catalog
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
