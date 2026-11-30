import "server-only"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { type Locale, translate } from "@pbgo/core/lib/i18n"
import { isMissing, missing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { ACTION_FIELDS, ACTIONS, CARD_KEYS, type ClientCatalog, MISSING_CATALOG } from "../lib/catalog"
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

const isCardKey = (key: string | null | undefined): key is (typeof CARD_KEYS)[number] => !!key && (CARD_KEYS as readonly string[]).includes(key)

/**
 * The catalog given to the board: the face of each card, the back of the cards, the mat, the pictograms of the four actions and the words of the board, all of it from the game's Sanity project. A picture it does not have is `null` and a text reads
 * `[missing: <key>]`, in the language asked, else English, never another language. The game reads what is published: a draft is not there yet.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // The faces, the back and the pictograms are SVG files, which the image CDN cannot convert or resize, and the mat is read into a canvas, which must not depend on a format the browser accepts: they are all served as they are
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, cards } = await getCatalog(sanity)

    const faces = { ...MISSING_CATALOG.faces }
    for (const card of cards) if (isCardKey(card.key)) faces[card.key] = url(card.image)

    const catalog: ClientCatalog = {
      faces,
      backUrl: url(game?.cardBack),
      matUrl: url(game?.mat),
      actions: Object.fromEntries(ACTIONS.map((action) => [action, url(game?.[ACTION_FIELDS[action]])])) as ClientCatalog["actions"],
      words: Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary,
    }
    reportMissing(module.slug, locale, catalog)
    return catalog
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
