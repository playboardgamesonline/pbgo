import { ARTICLES_TAG, type Article, readArticles } from "./articles"
import "server-only"
import { cache } from "react"
import type { AgeRules } from "@pbgo/core/lib/age-rules"
import { GAMES } from "@pbgo/games/registry"
import { ageRulesFor, buildCatalog, entryIn, type Catalog } from "./catalog"
import { readChangelog, type ChangelogEntry } from "./changelog"
import { readEditorial, type Editorial } from "./editorial"
import { readSanityGames } from "./sanity"

/** Tag of the cached Sanity read: `revalidateTag(CATALOG_TAG, { expire: 0 })` makes the next read ask Sanity again (a webhook of the project can do that). */
export const CATALOG_TAG = "catalog"
/** How long a Sanity answer is kept before the next read asks again (the stale one is served meanwhile). */
export const CATALOG_REVALIDATE_SECONDS = 600

// What was already logged by this server instance: a page read every few seconds must not repeat one line a thousand times
const reported = new Set<string>()
/** Logs a line of the catalog once per server instance. */
export function reportOnce(message: string) {
  if (reported.has(message)) return
  reported.add(message)
  console.warn(`[catalog] ${message}`)
}

/**
 * The hub catalog: the live games of the registry, then the other games of the platform's Sanity project, each with the values of its
 * game in the Studio (docs/catalog.md). The dataset is public, so nothing is needed to read it. The project is the one optional part:
 * when it does not answer the catalog is the live games alone, each with the little the registry knows of it (`registryRow`: a name,
 * players, a duration, no picture), so a game the site can play is always listed, and a game of the Studio only has no page (in
 * development the other games of the registry are listed too, as "Coming soon", so the hub can be seen whole). Read once per request;
 * the Sanity call itself is cached by Next for `CATALOG_REVALIDATE_SECONDS`.
 */
const readCatalog = cache(async (): Promise<Catalog> => {
  // When the project cannot be read, a developer's hub also lists the other games of the registry, by name, so that its grid is whole; a deployment never does
  const registryGames = process.env.NODE_ENV === "development"
  try {
    const read = await readSanityGames({ init: { next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [CATALOG_TAG] } } })
    for (const warning of read.warnings) reportOnce(warning)
    for (const game of read.skipped) reportOnce(`The game "${game.name || game.id}" of the Studio is left out: ${game.reason}`)
    return { entries: buildCatalog(GAMES, read.games), expansions: read.expansions, source: "ok" }
  } catch (error) {
    reportOnce(`The platform's Sanity project is unavailable, only the live games are listed, from the registry: ${error instanceof Error ? error.message : "unknown error"}`)
    return { entries: buildCatalog(GAMES, [], { registryGames }), expansions: [], source: "unavailable" }
  }
})

/**
 * The hub catalog (`readCatalog`), each game under the name it has in `locale` (its "Name in other languages" of the Studio: Omens is "Présages" in French), else its English one. Whatever prints a name gives the language of its page; what only looks a
 * game up by its slug needs none.
 */
export const getCatalog = cache(async (locale: string = "en"): Promise<Catalog> => {
  const catalog = await readCatalog()
  return { ...catalog, entries: catalog.entries.map((entry) => entryIn(entry, locale)) }
})

/**
 * The ages that a game and its expansions ask, for the age check of the tables (PLT-125): the "Minimum age" of the game and of each expansion in the platform's Sanity project, from the catalog and so as fresh as it is (ten minutes). It is what the routes that
 * open, join, set and start a table are given (`AgeRulesSource` of `@pbgo/core/lib/age-rules`). While the project cannot be read no game is known to ask for an age, so tables open without the check until it answers, rather than every game closing (one line
 * in the logs, as the catalog reports).
 */
export async function ageRulesOf(slug: string): Promise<AgeRules> {
  const catalog = await getCatalog()
  if (catalog.source === "unavailable") reportOnce("The platform's Sanity project is unavailable: no game is known to ask for an age, so tables open without the age check until it answers")
  return ageRulesFor(catalog.entries, catalog.expansions, slug)
}

/**
 * Which of these slugs are not games of the hub's catalog, and whether the catalog could be read in full: what the route that keeps a member's favourite games asks (`CatalogCheck` of `@pbgo/core/routes/api/hub/profile/route`). Any game of the catalog counts, live or still to
 * come, as the page of the games lists them. While the platform's Sanity project cannot be read the catalog is the live games alone (`complete` is false), so a slug it does not list may still be a game: the route does not take it for one that is not.
 */
export async function checkCatalogSlugs(slugs: readonly string[]): Promise<{ unknown: string[]; complete: boolean }> {
  const catalog = await getCatalog()
  const listed = new Set(catalog.entries.map((entry) => entry.slug))
  return { unknown: slugs.filter((slug) => !listed.has(slug)), complete: catalog.source === "ok" }
}

/**
 * The name of each of these slugs that is a game of the hub's catalog, and whether it is live: what the route of the e-mail of a launch asks (`GameNames` of `@pbgo/core/routes/api/hub/game-alerts/route`), which keeps the game's name in the words the member
 * agrees to and takes a request only for a game to come. A slug the catalog does not list is not in the map. The names are in `locale`, English by default.
 */
export async function catalogGameNames(slugs: readonly string[], locale?: string): Promise<Map<string, { name: string; live: boolean }>> {
  const wanted = new Set(slugs)
  const catalog = await getCatalog(locale)
  return new Map(catalog.entries.filter((entry) => wanted.has(entry.slug)).map((entry) => [entry.slug, { name: entry.game.name, live: entry.live }]))
}

/** The ids at BoardGameGeek of the games of the hub's catalog, live or to come: the ones that its search does not list a second time (`KnownGames` of `@pbgo/core/routes/api/hub/bgg/route`). */
export async function catalogBggIds(): Promise<ReadonlySet<number>> {
  const { entries } = await getCatalog()
  return new Set(entries.flatMap(({ game }) => (game.bggId === null ? [] : [game.bggId])))
}

/** Tag of the cached read of the editorial: `revalidateTag(EDITORIAL_TAG, { expire: 0 })` makes the next read ask Sanity again. */
export const EDITORIAL_TAG = "editorial"

/**
 * The announcements of the platform's Sanity project, for the signed-in home (`editorial.ts`). Cached for as long as the catalog is. The editorial is never needed to serve a page: when the project does not
 * answer there is none of it (and one line in the logs), and the home draws no banner.
 */
export const getEditorial = cache(async (): Promise<Editorial> => {
  try {
    return await readEditorial({ init: { next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [EDITORIAL_TAG] } } })
  } catch (error) {
    reportOnce(`The platform's editorial could not be read, the signed-in home shows none of it: ${error instanceof Error ? error.message : "unknown error"}`)
    return { announcements: [] }
  }
})

/** Tag of the cached read of the changelog: `revalidateTag(CHANGELOG_TAG, { expire: 0 })` makes the next read ask Sanity again. */
export const CHANGELOG_TAG = "changelog"

/**
 * The published entries of the changelog in the platform's Sanity project, the newest first, in every language (`changelog.ts`): the one source of `/changelog`, of the latest entries on About and of the
 * home's "What's new". Cached for as long as the catalog is, so a published entry is on the pages within ten minutes. When the project does not answer there are none (and one line in the logs).
 */
export const getChangelog = cache(async (): Promise<ChangelogEntry[]> => {
  try {
    return await readChangelog({ init: { next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [CHANGELOG_TAG] } } })
  } catch (error) {
    reportOnce(`The changelog could not be read, its pages show no entry: ${error instanceof Error ? error.message : "unknown error"}`)
    return []
  }
})

/**
 * The published articles of the platform's Sanity project, the newest first (`articles.ts`): the hub's `/news`, an article's page and the
 * latest on the signed-in home. Cached like the catalog, and asked again at once when the gamemaster publishes or takes one down
 * (`revalidateTag(ARTICLES_TAG)`). When the project does not answer there are none (and one line in the logs).
 */
export const getArticles = cache(async (): Promise<Article[]> => {
  try {
    return await readArticles({ init: { next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [ARTICLES_TAG] } } })
  } catch (error) {
    reportOnce(`The platform's articles could not be read, the hub shows none: ${error instanceof Error ? error.message : "unknown error"}`)
    return []
  }
})
