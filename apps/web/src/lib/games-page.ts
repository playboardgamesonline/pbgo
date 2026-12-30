import { pickLocalized, type CatalogEntry } from "@pbgo/catalog"
import { localeFor, type Locale } from "@pbgo/core/lib/i18n"
import { durationLabel, heroPicture, playersLabel } from "./game-card-props"
import { gameThumb } from "./game-thumb"
import { hrefIn, type SiteLocale } from "./i18n/locales"

// What `/games` puts forward between its rows: the games that just came out, at its top, and one more game further down. Pure, so that it is tested as it is.

/** How long a game stays among the new ones at the top of `/games`, in days from the day it went live: longer than the notice of the front page, since the page always has a top. */
export const NEW_GAMES_DAYS = 60

/** The most games the top of the page turns between. */
export const HERO_MAX = 5

/** The fewest it needs: with fewer new games, the most played ones fill it. */
export const HERO_MIN = 3

/** The games at the top of the page: the ones that went live lately (`launches`, the latest first), then, while they are fewer than `HERO_MIN`, the first ones of the trend. Only live games that have a background, which fills the top. */
export function heroGames(entries: readonly CatalogEntry[], launches: readonly { slug: string; at: string }[]): { entry: CatalogEntry; launchedAt: string | null }[] {
  const drawn = entries.filter((entry) => entry.live && heroPicture(entry.game).background)
  const fresh = launches.flatMap(({ slug, at }) => {
    const entry = drawn.find((one) => one.slug === slug)
    return entry ? [{ entry, launchedAt: at }] : []
  })
  const played = drawn.filter((entry) => !fresh.some((one) => one.entry.slug === entry.slug)).map((entry) => ({ entry, launchedAt: null }))
  return [...fresh.slice(0, HERO_MAX), ...played.slice(0, Math.max(0, HERO_MIN - fresh.length))]
}

/** The live games with the most players lately (`players`, by slug), `count` at the most: ordered by the figure that their cards show, the order of the trend, in which they come, between two that have the same one. */
export function topGames<T extends { slug: string; live: boolean }>(games: readonly T[], players: Readonly<Record<string, number>>, count: number): T[] {
  return games
    .filter((game) => game.live)
    .sort((a, b) => (players[b.slug] ?? 0) - (players[a.slug] ?? 0))
    .slice(0, count)
}

/** The game put forward between two rows: one of the live games that the page has not shown yet (`shown`), another one each week. None when they all were. */
export function spotlightGame(entries: readonly CatalogEntry[], shown: readonly string[], now: Date): CatalogEntry | null {
  // By slug, not in the order of the trend, which moves within the week
  const art = entries.filter((entry) => entry.live && heroPicture(entry.game).background).sort((a, b) => (a.slug < b.slug ? -1 : 1))
  const others = art.filter((entry) => !shown.includes(entry.slug))
  const week = Math.floor(now.getTime() / (7 * 24 * 3600_000))
  return others[week % others.length] ?? null
}

/** A game as the top of `/games` and its spotlight draw it: plain data, for a component of the browser. */
export type FeaturedGame = {
  slug: string
  name: string
  href: string
  background?: string
  logo?: string
  thumb: { picture?: string; logo?: string }
  description: { text: string; language: Locale } | null
  facts: string[]
}

export function featuredGame({ slug, game }: CatalogEntry, locale: SiteLocale): FeaturedGame {
  return {
    slug,
    name: game.name,
    href: hrefIn(`/game/${slug}`, locale),
    ...heroPicture(game),
    thumb: gameThumb(game),
    description: pickLocalized(game.descriptions, localeFor(locale)),
    facts: [playersLabel(game.players, locale), durationLabel(game.duration, locale)].filter((fact) => fact !== undefined),
  }
}
