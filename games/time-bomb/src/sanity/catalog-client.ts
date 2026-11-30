import "server-only"
import { TEAM_KEYS, type TeamKey, WIRE_KEYS, type WireKey } from "@time-bomb/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { type Locale, translate } from "@pbgo/core/lib/i18n"
import { isMissing } from "@pbgo/core/lib/missing"
import { fixedUrlFor, type SanityImageSource } from "@pbgo/core/sanity/image"
import { type ClientCatalog, MISSING_CATALOG, ROLE_KEYS, type RoleKey, roleKey } from "../lib/catalog"
import { type Vocabulary, WORD_FIELDS } from "../lib/words"
import { getCatalog } from "./catalog"

const reported = new Set<string>()

/** One line in the server log per text Sanity does not have, once per language: the same report as core's `skinFor`. */
function reportMissing(slug: string, locale: Locale, catalog: ClientCatalog) {
  for (const text of [...Object.values(catalog.words), ...Object.values(catalog.teams), ...Object.values(catalog.wireNames)].filter(isMissing)) {
    const id = `${slug}:${locale}:${text}`
    if (reported.has(id)) continue
    reported.add(id)
    console.error(`[missing] ${slug} (${locale}): ${text.slice("[missing: ".length, -1)} is not in Sanity`)
  }
}

const isTeam = (key: string | null | undefined): key is TeamKey => !!key && (TEAM_KEYS as readonly string[]).includes(key)
const isWire = (key: string | null | undefined): key is WireKey => !!key && (WIRE_KEYS as readonly string[]).includes(key)
const isRole = (key: string): key is RoleKey => (ROLE_KEYS as string[]).includes(key)

/**
 * The catalog given to the board: the faces of the role cards and of the wire cards, the two backs, the wire cutters token and the mat, the names of the teams and of the wire cards and the words of the board, all of it from the game's Sanity project.
 * A picture it does not have is `null` and a text reads `[missing: <key>]`, in the language asked, else English, never another language. The game reads what is published: a draft is not there yet.
 */
export async function getClientCatalog({ game: module, locale, sanity }: LoaderContext): Promise<ClientCatalog> {
  if (!sanity) return MISSING_CATALOG
  // The pictures are read into canvases: the image CDN could convert them to another format by what the browser accepts, which a canvas must not depend on, so they are served as they are
  const url = (source: SanityImageSource | null | undefined) => (source ? fixedUrlFor(module, source).url() : null)
  try {
    const { game, texts, teams, roleCards, wireCards } = await getCatalog(sanity)

    const roles = { ...MISSING_CATALOG.roles }
    for (const card of roleCards) {
      if (!isTeam(card.team) || typeof card.face !== "number") continue
      const key = roleKey(card.team, card.face)
      if (isRole(key)) roles[key] = url(card.image)
    }
    const wires = { ...MISSING_CATALOG.wires }
    const wireNames = { ...MISSING_CATALOG.wireNames }
    for (const card of wireCards) {
      if (!isWire(card.key)) continue
      wires[card.key] = url(card.image)
      wireNames[card.key] = translate(card.name, locale)?.trim() || wireNames[card.key]
    }
    const teamNames = { ...MISSING_CATALOG.teams }
    for (const team of teams) if (isTeam(team.key)) teamNames[team.key] = translate(team.name, locale)?.trim() || teamNames[team.key]

    const catalog: ClientCatalog = {
      roles,
      wires,
      roleBackUrl: url(game?.roleCardBack),
      wireBackUrl: url(game?.wireCardBack),
      wireCuttersUrl: url(game?.wireCutters),
      matUrl: url(game?.mat),
      teams: teamNames,
      wireNames,
      words: Object.fromEntries(WORD_FIELDS.map((field) => [field, translate(texts?.[field], locale)?.trim() || MISSING_CATALOG.words[field]])) as Vocabulary,
    }
    reportMissing(module.slug, locale, catalog)
    return catalog
  } catch (error) {
    console.error("Sanity catalog unavailable", error)
    return MISSING_CATALOG
  }
}
