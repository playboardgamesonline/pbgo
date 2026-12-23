import "server-only"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { type Locale, translate } from "@pbgo/core/lib/i18n"
import { isMissing, missing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, engineKeyOf, faceFor, MISSING_CATALOG, NAMED_KEYS } from "../lib/catalog"
import { type Vocabulary, WORD_FIELDS } from "../lib/words"
import { getCatalog } from "./catalog"

const reported = new Set<string>()

/** One line in the server log per text Sanity does not have, once per language: the same report as core's `skinFor`. */
function reportMissing(slug: string, locale: Locale, catalog: ClientCatalog) {
  for (const text of [...Object.values(catalog.words), ...Object.values(catalog.names), ...Object.values(catalog.effects)].filter(isMissing)) {
    const id = `${slug}:${locale}:${text}`
    if (reported.has(id)) continue
    reported.add(id)
    console.error(`[missing] ${slug} (${locale}): ${text.slice("[missing: ".length, -1)} is not in Sanity`)
  }
}

/**
 * The catalog given to the board, Flip 7's with the Special Number cards: the pictures of the cards, of their back and of the two stickers, the name of each card named by words and the words of the board, all of it from the game's Sanity
 * project. A picture it does not have is `null` and a text reads `[missing: <key>]`, in the language asked, else English, never another language.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // The faces are SVG files, which the image CDN cannot convert or resize: they are served as they are
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, numbers, specials, actions, modifiers } = await getCatalog(sanity)

    const faces = { ...MISSING_CATALOG.faces }
    for (const [type, cards] of [
      ["numberCard", numbers],
      ["specialCard", specials],
      ["actionCard", actions],
      ["modifierCard", modifiers],
    ] as const) {
      for (const card of cards) {
        const key = card.key ? engineKeyOf(type, card.key) : null
        if (key && key in faces) faces[key] = url(faceFor(card, locale))
      }
    }
    const names = { ...MISSING_CATALOG.names }
    const effects = { ...MISSING_CATALOG.effects }
    for (const card of [...specials, ...actions]) {
      if (!card.key || !(NAMED_KEYS as readonly string[]).includes(card.key)) continue
      names[card.key] = translate(card.name, locale)?.trim() || names[card.key]!
      effects[card.key] = translate(card.effect, locale)?.trim() || effects[card.key]!
    }

    const catalog: ClientCatalog = {
      faces,
      names,
      effects,
      backUrl: url(game?.cardBack),
      bustUrl: url(game?.bust),
      bonusUrl: url(game?.bonus),
      words: Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary,
    }
    reportMissing(module.slug, locale, catalog)
    return catalog
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
