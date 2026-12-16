import "server-only"
import { engineTextKeys } from "@pbgo/engine-kit"
import { cache } from "react"
import { sanityClient } from "../sanity/client"
import { type SanityImageSource, urlFor } from "../sanity/image"
import { CORE_ERROR_MESSAGES } from "./api"
import type { GameEntry, GameModule } from "./binding"
import { DEFAULT_LOCALE, type Locale, translate, type Localized, written } from "./i18n"
import { getLocale, getPlatformLanguage } from "./locale-server"
import { inPlatformLanguage } from "./platform-words"
import { isMissing } from "./missing"
import { mediaUrl } from "./settings"
import { baseSkin, type DecorImage, mergeSkin, type Skin, type SkinDefaults } from "./skin"

/** Cache tag of a game's skin and texts (revalidated when the admin saves). */
export const skinTag = (slug: string) => `${slug}:skin`

type ImageRef = (SanityImageSource & { asset?: { _ref?: string }; ratio?: number; mime?: string }) | null | undefined
type SanityGame = Pick<GameEntry, "sanityProjectId">

type SkinDoc = {
  interface?: {
    background?: ImageRef
    pattern?: ImageRef
    decorTop?: ImageRef
    decorBottom?: ImageRef
    hero?: ImageRef
    hostIcon?: ImageRef
    playerColors?: string[]
    desktopOnly?: boolean
  } | null
  texts?: ({
    errorMessages?: { code?: string; message?: Localized }[]
    engineTexts?: { key?: string; text?: Localized }[]
    victoryPhrases?: Localized<string[]>
  } & Record<string, unknown>) | null
} | null

const IMG = "{asset, crop, hotspot, \"ratio\": asset->metadata.dimensions.aspectRatio, \"mime\": asset->mimeType}"

/** GROQ of the skin from the `interface` and `texts` documents: the published ones by default, the draft ids when the admin reads what the Studio shows. The ids are constants of the server, never user input. */
export const skinQuery = (ids = { interface: "interface", texts: "texts" }) => `{
  "interface": *[_id == "${ids.interface}"][0]{ "background": background${IMG}, "pattern": pattern${IMG}, "decorTop": decorTop${IMG}, "decorBottom": decorBottom${IMG}, "hero": hero${IMG}, "hostIcon": hostIcon${IMG}, playerColors, desktopOnly },
  "texts": *[_id == "${ids.texts}"][0]{ victoryPhrases, ui_home, ui_lobby, ui_game, errorMessages, engineTexts }
}`

export const SKIN_QUERY = skinQuery()

const has = (i: ImageRef): i is NonNullable<ImageRef> => !!i?.asset?._ref

const image = (game: SanityGame, i: ImageRef, width: number) => (has(i) ? urlFor(game, i).width(width).url() : null)

// SVG (icons, masks): served same-origin, not resized
const picto = (game: SanityGame, i: ImageRef) => (has(i) ? (i.mime === "image/svg+xml" ? mediaUrl(urlFor(game, i).url()) : mediaUrl(urlFor(game, i).width(256).url())) : null)

function decor(game: SanityGame, i: ImageRef): DecorImage | null {
  if (!has(i)) return null
  const full = urlFor(game, i).width(3000).url()
  return { url: full, srcSet: `${urlFor(game, i).width(1600).url()} 1600w, ${full} 3000w`, ratio: i.ratio ?? null }
}

const HEX = /^#[0-9a-fA-F]{6}$/

export type { SkinDoc }

/**
 * What Sanity says of the skin, in a language. The texts of the game (the victory sentences, the messages of its own errors) follow the chain of every
 * text: the language asked, else English, else nothing, and the skin then keeps its `[missing: <key>]` marker or draws nothing. What the platform already words in every language
 * (the labels of the interface, the messages of its own errors) is replaced only by what is written in that very language: a label typed in English must not take the place of
 * the Spanish one.
 */
export function toSkin(game: SanityGame, doc: SkinDoc, locale: Locale = DEFAULT_LOCALE): Partial<SkinDefaults> {
  const ui = doc?.interface
  const t = doc?.texts
  const labels = Object.fromEntries(
    ["ui_home", "ui_lobby", "ui_game"].flatMap((g) => Object.entries((t?.[g] as Record<string, Localized>) ?? {}).map(([k, v]) => [k, written(v, locale)?.trim()])),
  )
  const colors = (ui?.playerColors ?? []).filter((c) => HEX.test(c))
  const phrases = (translate(t?.victoryPhrases, locale) ?? []).filter((p) => p.trim())
  const errors = (t?.errorMessages ?? []).flatMap((e) => {
    const message = (e.code && e.code in CORE_ERROR_MESSAGES ? written(e.message, locale) : translate(e.message, locale))?.trim()
    return e.code && message ? [[e.code, message]] : []
  })
  // The words of the engine's options and score lines are the game's own: the language asked, else English, else nothing
  const engineTexts = (t?.engineTexts ?? []).flatMap((e) => {
    const text = translate(e.text, locale)?.trim()
    return e.key && text ? [[e.key, text]] : []
  })
  return {
    decor: {
      background: image(game, ui?.background, 2400),
      pattern: image(game, ui?.pattern, 512),
      top: decor(game, ui?.decorTop),
      bottom: decor(game, ui?.decorBottom),
      hero: image(game, ui?.hero, 1400),
    },
    hostIcon: picto(game, ui?.hostIcon),
    ...(colors.length ? { playerColors: colors } : {}),
    ...(typeof ui?.desktopOnly === "boolean" ? { desktopOnly: ui.desktopOnly } : {}),
    errors: Object.fromEntries(errors),
    engineTexts: Object.fromEntries(engineTexts),
    ...(phrases.length ? { victoryPhrases: phrases } : {}),
    texts: labels,
  }
}

/** `slug:locale:key` of the texts already reported, so the log holds one line per missing text and not one per request. */
const reported = new Set<string>()

/** Logs the required texts of the skin that Sanity does not hold (the page shows their `[missing: <key>]` marker), once per game, language and key. */
function reportMissing(game: GameModule, locale: Locale, skin: Skin) {
  const keys = [
    ...(skin.victoryPhrases.some(isMissing) ? ["victoryPhrases"] : []),
    ...(game.binding.ERROR_CODES ?? []).filter((code) => !skin.errors[code]).map((code) => `errorMessages.${code}`),
    ...(game.binding.GAME ? engineTextKeys(game.binding.GAME).required.filter((key) => !skin.engineTexts[key]).map((key) => `engineTexts.${key}`) : []),
  ]
  for (const key of keys) {
    const id = `${game.slug}:${locale}:${key}`
    if (reported.has(id)) continue
    reported.add(id)
    console.error(`[missing] ${game.slug} (${locale}): ${key} is not in Sanity`)
  }
}

const skinFor = cache(async (game: GameModule, locale: Locale): Promise<Skin> => {
  const base = baseSkin(game.binding, locale)
  const client = sanityClient(game)
  if (!client) return base
  try {
    const doc = await client.fetch<SkinDoc>(SKIN_QUERY, {}, { next: { tags: [skinTag(game.slug)], revalidate: 60 } })
    const skin = mergeSkin(base, toSkin(game, doc, locale))
    reportMissing(game, locale, skin)
    return skin
  } catch (error) {
    console.error("Sanity skin unavailable", error)
    return base
  }
})

/**
 * Skin of a game in the visitor's language; explicit `locale` for renders that do not depend on the request. A visitor who reads a language of the platform that the games
 * lack reads the game in English and the platform's words of its screen in their language (`inPlatformLanguage`).
 */
export async function loadSkin(game: GameModule, locale?: Locale): Promise<Skin> {
  if (locale) return skinFor(game, locale)
  const [skin, language] = await Promise.all([skinFor(game, await getLocale()), getPlatformLanguage()])
  return inPlatformLanguage(skin, language)
}
