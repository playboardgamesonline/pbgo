import "server-only"
import { BONUS_TILES, type BonusTile, COLORS, type Color, faceKey, RATING_KEYS, type RatingKey, VALUES, type Value } from "@hanabi/engine"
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
  const texts = [...Object.values(catalog.words), ...Object.values(catalog.suits).map((suit) => suit.name), ...Object.values(catalog.tiles).map((tile) => tile.name), ...Object.values(catalog.ratings).flatMap((rating) => [rating.label, rating.line])]
  for (const text of texts.filter(isMissing)) {
    const id = `${slug}:${locale}:${text}`
    if (reported.has(id)) continue
    reported.add(id)
    console.error(`[missing] ${slug} (${locale}): ${text.slice("[missing: ".length, -1)} is not in Sanity`)
  }
}

const isColor = (key: string | null | undefined): key is Color => key != null && (COLORS as readonly string[]).includes(key)
const isTile = (key: string | null | undefined): key is BonusTile => key != null && (BONUS_TILES as readonly string[]).includes(key)
const isValue = (rank: number | null | undefined): rank is Value => rank != null && (VALUES as readonly number[]).includes(rank)
const HEX = /^#[0-9a-f]{6}$/i

/** The field of `texts` that holds the words of a rating, as the Studio names it (`ratingField` of its constants) */
const RATING_FIELDS = {
  risible: "ratingRisible",
  mediocre: "ratingMediocre",
  honorable: "ratingHonorable",
  excellent: "ratingExcellent",
  extraordinary: "ratingExtraordinary",
  legendary: "ratingLegendary",
  divine: "ratingDivine",
} as const satisfies Record<RatingKey, string>

/**
 * The catalog given to the board: the faces of the 35 cards (the base game's 25 and the ten of the two expansions of Grands Feux), the back, the game mat, the blue token and the Error tiles, the seven colours (their name, the hex code of their
 * numbers, their pictogram and their burst), the six bonus tiles of 5 Flamboyants, the words of the seven ratings and the words of the board, all of it from the game's Sanity project. A picture it does not have is `null` and a text reads
 * `[missing: <key>]`, in the language asked, else English, never another language. A colour or a tile the engine does not know, or a hex code that is not `#RRGGBB`, is left out.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // The pictures are SVG and WebP files: the image CDN could convert them to another format by what the browser accepts, which a canvas that paints a picture must not depend on, so they are served as they are
  const url = (source: { asset?: unknown } | null | undefined) => (source?.asset ? fixedUrlFor(module, source as SanityImageSource).url() : null)
  const said = (text: Partial<Record<Locale, string>> | null | undefined, key: string) => translate<string>(text ?? undefined, locale)?.trim() || missing(key)
  try {
    const { game, texts, suits, cards, tiles } = await getCatalog(sanity)

    const faces = { ...MISSING_CATALOG.faces }
    for (const card of cards) if (isColor(card.suit) && isValue(card.rank)) faces[faceKey(card.suit, card.rank)] = url(card.card)

    const art = { ...MISSING_CATALOG.suits }
    for (const suit of suits) {
      if (!isColor(suit.key)) continue
      art[suit.key] = {
        name: said(suit.name, `suits.${suit.key}.name`),
        color: suit.color && HEX.test(suit.color) ? suit.color : null,
        pictogram: url(suit.pictogram),
        firework: url(suit.firework),
      }
    }

    const tileArt = { ...MISSING_CATALOG.tiles }
    for (const tile of tiles ?? []) if (isTile(tile.key)) tileArt[tile.key] = { name: said(tile.name, `tiles.${tile.key}.name`), icon: url(tile.icon) }

    const ratings = Object.fromEntries(
      RATING_KEYS.map((key) => {
        const words = texts?.[RATING_FIELDS[key]]
        return [key, { label: said(words?.label, `ratings.${key}.label`), line: said(words?.line, `ratings.${key}.line`) }]
      }),
    ) as ClientCatalog["ratings"]

    const catalog: ClientCatalog = {
      faces,
      back: url(game?.cardBack),
      mat: url(game?.mat),
      clueToken: url(game?.clueToken),
      holder: game?.holder ?? null,
      mistakes: url(game?.mistakes),
      suits: art,
      tiles: tileArt,
      ratings,
      words: Object.fromEntries(WORD_FIELDS.map((field) => [field, said(texts?.[field], field)])) as Vocabulary,
    }
    reportMissing(module.slug, locale, catalog)
    return catalog
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
