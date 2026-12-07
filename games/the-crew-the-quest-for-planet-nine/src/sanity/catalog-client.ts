import "server-only"
import { type CardKey, type Color, COLORS, colorKey, ROCKET_VALUES, type RocketKey, type TaskKey, type Token, TOKENS, VALUES, type Value } from "@the-crew-the-quest-for-planet-nine/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { type Locale, translate } from "@pbgo/core/lib/i18n"
import { isMissing, missing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { byColor, type ClientCatalog, MISSING_CATALOG } from "../lib/catalog"
import { type Vocabulary, WORD_FIELDS } from "../lib/words"
import { getCatalog } from "./catalog"

const reported = new Set<string>()

/** One line in the server log per text Sanity does not have, once per language: the same report as core's `skinFor`. */
function reportMissing(slug: string, locale: Locale, catalog: ClientCatalog) {
  const texts = [...Object.values(catalog.words), ...Object.values(catalog.colors).map((color) => color.name)]
  for (const text of texts.filter(isMissing)) {
    const id = `${slug}:${locale}:${text}`
    if (reported.has(id)) continue
    reported.add(id)
    console.error(`[missing] ${slug} (${locale}): ${text.slice("[missing: ".length, -1)} is not in Sanity`)
  }
}

const isColor = (key: string | null): key is Color => key !== null && (COLORS as readonly string[]).includes(key)
const isToken = (key: string | null): key is Token => key !== null && (TOKENS as readonly string[]).includes(key)
const isValue = (value: number | null): value is Value => value !== null && (VALUES as readonly number[]).includes(value)

/** The key of a color card or a task card, or null for a color or a value that is none of the engine's (a draft read by mistake) */
const colorCardOf = (color: string | null, value: number | null): TaskKey | null => (isColor(color) && isValue(value) ? colorKey(color, value) : null)

/** The key of a rocket card, or null for a value that is none of the engine's */
const rocketOf = (value: number | null): RocketKey | null => (value !== null && (ROCKET_VALUES as readonly number[]).includes(value) ? (`rocket-${value}` as RocketKey) : null)

/** A colour as the Studio checks it, `#RRGGBB`, or null: anything else is not painted */
const hexOf = (value: string | null | undefined): string | null => (value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : null)

/**
 * The catalog given to the board: the faces of the playing cards and of the task cards with their backs, the pictures of the tokens, the colors with their names, their colours and their pictograms, and the words of the board, all of it from the game's Sanity
 * project. A picture it does not have is `null`, a colour it does not have is `null`, and a text reads `[missing: <key>]`, in the language asked, else English, never another language.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // The pictures are served as they are: the image CDN could convert them to another format by what the browser accepts, which a canvas that reads a picture must not depend on
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, colors, colorCards, rocketCards, taskCards, taskTokens } = await getCatalog(sanity)

    const colorsOf = byColor((key) => ({ ...MISSING_CATALOG.colors[key] }))
    const inkOfColor = byColor((): string | null => null)
    for (const color of colors) {
      if (!isColor(color.key)) continue
      colorsOf[color.key] = { name: translate(color.name, locale)?.trim() || colorsOf[color.key].name, pictogram: url(color.pictogram) }
      inkOfColor[color.key] = hexOf(color.color)
    }

    const faces = { ...MISSING_CATALOG.faces }
    const inks = { ...MISSING_CATALOG.inks }
    for (const color of COLORS) for (const value of VALUES) inks[colorKey(color, value)] = inkOfColor[color]
    for (const card of colorCards) {
      const key = colorCardOf(card.color, card.value)
      if (key) faces[key] = url(card.image)
    }
    for (const card of rocketCards) {
      const key = rocketOf(card.value)
      if (!key) continue
      faces[key] = url(card.image)
      inks[key] = hexOf(card.color)
    }

    const tasks = { ...MISSING_CATALOG.tasks }
    for (const card of taskCards) {
      const key = colorCardOf(card.color, card.value)
      if (key) tasks[key] = url(card.image)
    }
    const tokens = { ...MISSING_CATALOG.tokens }
    for (const token of taskTokens) if (isToken(token.key)) tokens[token.key] = url(token.image)

    const catalog: ClientCatalog = {
      faces: faces as Record<CardKey, string | null>,
      inks: inks as Record<CardKey, string | null>,
      backUrl: url(game?.cardBack),
      tasks,
      taskBackUrl: url(game?.taskCardBack),
      tokens,
      radio: { green: url(game?.radioTokenGreen), red: url(game?.radioTokenRed) },
      colors: colorsOf,
      words: Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary,
    }
    reportMissing(module.slug, locale, catalog)
    return catalog
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
