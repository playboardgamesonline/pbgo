import { indexEntry } from "@pbgo/catalog/filter"
import { gameShelves, ROW_IN_VIEW, varyShelves } from "@pbgo/catalog/shelves"
import { GAMES, isBetaGame, recentLaunches } from "@pbgo/games/registry"
import { BrowseRows, SearchedHead } from "@/components/browse-rows"
import { GameList, ResultsHeading } from "@/components/game-list"
import { GameSearch } from "@/components/game-search"
import { GameSpotlight } from "@/components/game-spotlight"
import { GamesHero } from "@/components/games-hero"
import { GamesOpenTables } from "@/components/games-open-tables"
import { ShelfRows, TopGames } from "@/components/home-sections"
import { ListPageHeader } from "@/components/list-page-header"
import { PageSearchField } from "@/components/site-search-buttons"
import { SiteFooter } from "@/components/site-footer"
import { SortGames } from "@/components/sort-games"
import { catalogCardProps } from "@/lib/game-card-props"
import { gameThumb } from "@/lib/game-thumb"
import { featuredGame, heroGames, NEW_GAMES_DAYS, spotlightGame } from "@/lib/games-page"
import { GAMES_PAGE_TEXTS } from "@/lib/i18n/games-page"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import type { SiteLocale } from "@/lib/i18n/locales"
import { getTrendingCatalog } from "@/lib/trending-catalog"

/** After how many shelves a game is put forward, once near the top and once further down, so that the rows never go on for long. */
const FIRST_SPOTLIGHT = 2
const SECOND_SPOTLIGHT = 6

/** How many covers stand beside the offer to open a table. */
const TABLE_COVERS = 3

/**
 * The games of the catalog, as a streaming app shows its own: what just came out at the top, one game at a time (`GamesHero`), the ten with the most players lately, with their place (`TopGames`), then the shelves by kind of game, cut by what is
 * not a row of cards: the open tables (`GamesOpenTables`, read by the browser) and a game put forward, twice, others each week (`GameSpotlight`). A shelf does not open on the games that the rows over it opened on (`varyShelves`). The whole list
 * follows, the ones to play now first, then the ones to come, each group in the order of the catalog (docs/catalog.md). A search is written in the window of the navbar (`SiteSearch`) and its results take the place of all that; the menu over the cards (`SortGames`)
 * orders the list (Trending, the catalog's own order, A–Z or Newest), in the browser, on the index that the page sends with the cards (`GameSearch`), so the page stays
 * static and its HTML lists every game. The picks and the order are in the address, so a link opens the list as it was left; the text of the search is not.
 */
export async function GamesView({ locale }: { locale: SiteLocale }) {
  const t = HUB_TEXTS[locale]
  const { entries, recentPlayers } = await getTrendingCatalog(locale)
  const games = entries.map((entry) => ({ ...indexEntry(entry), props: catalogCardProps(entry, locale) }))
  const now = new Date()

  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" })
  const hero = heroGames(entries, recentLaunches(now, GAMES, NEW_GAMES_DAYS)).map(({ entry, launchedAt }) => ({
    ...featuredGame(entry, locale),
    badge: launchedAt && `${GAMES_PAGE_TEXTS[locale].isNew} · ${day.format(new Date(`${launchedAt}T00:00:00Z`))}`,
    beta: isBetaGame(entry.slug) ? t.card.beta : null,
  }))

  const live = entries.filter((entry) => entry.live)
  const first = live.slice(0, ROW_IN_VIEW).map(({ slug }) => slug)
  const shelves = varyShelves(gameShelves(games), first)
  const openers = (from: number, to: number) => shelves.slice(from, to).flatMap((shelf) => shelf.games.slice(0, ROW_IN_VIEW).map(({ slug }) => slug))
  const top = hero.map(({ slug }) => slug)
  const spotlight = spotlightGame(entries, [...top, ...first, ...openers(0, FIRST_SPOTLIGHT)], now)
  // By then the page has shown every game: the second one is only kept from being the first, a game of the top or one that the row over it opens on
  const second = spotlightGame(entries, [...top, ...(spotlight ? [spotlight.slug] : []), ...openers(SECOND_SPOTLIGHT - 1, SECOND_SPOTLIGHT)], now)
  const pickable = live.map(({ slug, game }) => ({ value: slug, label: game.name, cover: gameThumb(game) }))
  const covers = live.slice(0, TABLE_COVERS).map(({ slug, game }) => ({ slug, ...gameThumb(game, 520) }))

  // The page keeps its whole height (the consent banner floats over it) and starts at the top of the window: the art of its top runs under the navbar
  return (
    <GameSearch games={games}>
      <div className="flex min-h-svh flex-col">
        <main className="flex-1">
          <BrowseRows>
            <h1 className="sr-only">{t.games.title}</h1>
            {hero.length > 0 ? <GamesHero games={hero} /> : <div className="h-navbar" />}
            {/* The room over the field of the search, which only a phone with no tab bar has */}
            <div className="h-6 md:hidden [html[data-tab-bar]_&]:hidden" />
          </BrowseRows>
          <SearchedHead>
            <ListPageHeader title={t.games.title} tab phoneHead="none" />
          </SearchedHead>
          <PageSearchField />

          <BrowseRows>
            <TopGames games={games} players={recentPlayers} locale={locale} />
            <GamesOpenTables games={pickable} covers={covers} />
            <ShelfRows shelves={shelves.slice(0, FIRST_SPOTLIGHT)} locale={locale} />
            {spotlight && <GameSpotlight game={featuredGame(spotlight, locale)} locale={locale} />}
            <ShelfRows shelves={shelves.slice(FIRST_SPOTLIGHT, SECOND_SPOTLIGHT)} locale={locale} />
            {second && shelves.length > SECOND_SPOTLIGHT && <GameSpotlight game={featuredGame(second, locale)} locale={locale} />}
            <ShelfRows shelves={shelves.slice(SECOND_SPOTLIGHT)} locale={locale} />
          </BrowseRows>

          <section id="results" aria-label={t.games.title} className="w-full scroll-mt-navbar px-gutter pt-10 pb-section max-sm:[--gutter:1.5rem]">
            <div className="mb-4 flex items-end justify-between gap-4">
              <ResultsHeading />
              <SortGames />
            </div>
            <GameList />
          </section>
        </main>

        <SiteFooter locale={locale} />
      </div>
    </GameSearch>
  )
}
