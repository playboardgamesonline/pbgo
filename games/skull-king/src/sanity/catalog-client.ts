import "server-only"
import { CARD_KEYS, type CardKey, NUMBERS, SPECIAL_KEYS, type SpecialKey, SUITS, type Suit, suitedKey } from "@skull-king/engine"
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
  const texts = [...Object.values(catalog.words), ...Object.values(catalog.specials), ...Object.values(catalog.effects), ...Object.values(catalog.suits).map((suit) => suit.name)]
  for (const text of texts.filter(isMissing)) {
    const id = `${slug}:${locale}:${text}`
    if (reported.has(id)) continue
    reported.add(id)
    console.error(`[missing] ${slug} (${locale}): ${text.slice("[missing: ".length, -1)} is not in Sanity`)
  }
}

const isSuit = (key: string | null): key is Suit => key !== null && (SUITS as readonly string[]).includes(key)
const isSpecial = (key: string | null): key is SpecialKey => key !== null && (SPECIAL_KEYS as readonly string[]).includes(key)
/** The face key of a suited card, or null for a suit or a number that is no card of the engine (a draft read by mistake) */
const suitedOf = (suit: string | null, number: number | null): CardKey | null =>
  isSuit(suit) && number !== null && (NUMBERS as readonly number[]).includes(number) ? suitedKey(suit, number as (typeof NUMBERS)[number]) : null

/**
 * The catalog given to the board: the faces of the cards, the back of the deck, the bid cards, the suits with their names and pictograms, the names of the special faces and the words of the board, all of it from the game's Sanity project. A picture it does not
 * have is `null` and a text reads `[missing: <key>]`, in the language asked, else English, never another language.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // The pictures are WebP files: the image CDN could convert them to another format by what the browser accepts, which a canvas that reads a picture must not depend on, so they are served as they are
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, suits, suited, specials } = await getCatalog(sanity)

    const faces = { ...MISSING_CATALOG.faces }
    for (const card of suited) {
      const key = suitedOf(card.suit, card.number)
      if (key) faces[key] = url(card.image)
    }
    const names = { ...MISSING_CATALOG.specials }
    const effects = { ...MISSING_CATALOG.effects }
    for (const card of specials) {
      if (!isSpecial(card.key)) continue
      faces[card.key] = url(card.image)
      names[card.key] = translate(card.name, locale)?.trim() || names[card.key]
      effects[card.key] = translate(card.effect, locale)?.trim() || effects[card.key]
    }
    const suitsOf = Object.fromEntries(SUITS.map((key) => [key, { ...MISSING_CATALOG.suits[key] }])) as ClientCatalog["suits"]
    for (const suit of suits) {
      if (!isSuit(suit.key)) continue
      suitsOf[suit.key] = { name: translate(suit.name, locale)?.trim() || suitsOf[suit.key].name, pictogram: url(suit.pictogram) }
    }

    const catalog: ClientCatalog = {
      faces: Object.fromEntries(CARD_KEYS.map((key) => [key, faces[key]])) as Record<CardKey, string | null>,
      backUrl: url(game?.cardBack),
      bids: { low: url(game?.bidCardLow), high: url(game?.bidCardHigh), back: url(game?.bidCardBack) },
      suits: suitsOf,
      specials: names,
      effects,
      words: Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary,
    }
    reportMissing(module.slug, locale, catalog)
    return catalog
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
