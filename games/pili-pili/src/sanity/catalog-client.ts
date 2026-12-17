import "server-only"
import { CARD_KEYS, type CardKey, MISSION_KEYS, type MissionKey } from "@pili-pili/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { type Locale, translate } from "@pbgo/core/lib/i18n"
import { isMissing, missing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, MISSING_CATALOG } from "../lib/catalog"
import { type Vocabulary, WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY, type CatalogResult } from "./queries"

const reported = new Set<string>()

/** One line in the server log per text Sanity does not have, once per language: the same report as core's `skinFor`. */
function reportMissing(slug: string, locale: Locale, catalog: ClientCatalog) {
  const texts = [...Object.values(catalog.words), ...Object.values(catalog.missions).flatMap((mission) => [mission.name, mission.effect])]
  for (const text of texts.filter(isMissing)) {
    const id = `${slug}:${locale}:${text}`
    if (reported.has(id)) continue
    reported.add(id)
    console.error(`[missing] ${slug} (${locale}): ${text.slice("[missing: ".length, -1)} is not in Sanity`)
  }
}

const isCardKey = (key: string | null | undefined): key is CardKey => !!key && (CARD_KEYS as readonly string[]).includes(key)
const isMissionKey = (key: string | null | undefined): key is MissionKey => !!key && (MISSION_KEYS as readonly string[]).includes(key)

/**
 * The catalog given to the board: the faces and the backs of the cards and of the Mission cards, the names and the effects of the missions and the words of the board, all of it from the game's Sanity project,
 * cached 60 s. A picture it does not have is `null` and a text reads `[missing: <key>]`, in the language asked, else English, never another language. With no project (none is made yet) every picture is a
 * stand-in and every word a marker.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // The pictures are served as they are uploaded: a canvas that reads a picture must not depend on a format the image CDN picks by the browser
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, cards, missions } = await sanity.fetch<CatalogResult>(CATALOG_QUERY, {}, { next: { revalidate: 60, tags: ["pili-pili:catalog"] } })
    const faces = { ...MISSING_CATALOG.faces }
    for (const card of cards ?? []) if (isCardKey(card.key)) faces[card.key] = url(card.image as SanityImageSource | null)
    const missionsOf = Object.fromEntries(MISSION_KEYS.map((key) => [key, { ...MISSING_CATALOG.missions[key] }])) as ClientCatalog["missions"]
    for (const mission of missions ?? []) {
      if (!isMissionKey(mission.key)) continue
      const before = missionsOf[mission.key]
      missionsOf[mission.key] = { face: url(mission.image as SanityImageSource | null), name: translate(mission.name, locale)?.trim() || before.name, effect: translate(mission.effect, locale)?.trim() || before.effect }
    }
    const catalog: ClientCatalog = {
      faces,
      backUrl: url(game?.cardBack as SanityImageSource | null),
      missions: missionsOf,
      missionBackUrl: url(game?.missionBack as SanityImageSource | null),
      piliUrl: url(game?.piliCounter as SanityImageSource | null),
      words: Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || missing(field)])) as Vocabulary,
    }
    reportMissing(module.slug, locale, catalog)
    return catalog
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
