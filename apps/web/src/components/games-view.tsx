import { indexCredits } from "@pbgo/catalog/credits"
import { indexEntry } from "@pbgo/catalog/filter"
import { getCatalog } from "@pbgo/catalog/server"
import { BrowseRows } from "@/components/browse-rows"
import { GameList, ResultsHeading } from "@/components/game-list"
import { GameSearch } from "@/components/game-search"
import { HeroSearch } from "@/components/hero-search"
import { GamesOpenTables } from "@/components/games-open-tables"
import { GamesPhoneSearch } from "@/components/games-phone-search"
import { GameShelves, PopularGames } from "@/components/home-sections"
import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"
import { SortGames } from "@/components/sort-games"
import { catalogCardProps } from "@/lib/game-card-props"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import type { SiteLocale } from "@/lib/i18n/locales"

/**
 * Every game of the catalog in one list, the ones to play now first, then the ones to come, each group in the order of the Studio, its hotness (docs/catalog.md): the list
 * the home used to be. The search bar above it (`HeroSearch`, with its filters) filters it as the visitor types and picks, and the menu over the cards (`SortGames`)
 * orders it (Trending, the catalog's own order, A–Z or Newest), in the browser, on the index that the page sends with the cards (`GameSearch`), so the page stays
 * static and its HTML lists every game. The picks and the order are in the address, so a link opens the list as it was left; the text of the search is not.
 * The home links here from its "Popular games" ("See all"). Until the visitor searches or picks a filter, rows come first, like a streaming app's: the open tables (`GamesOpenTables`, read by the browser), the most popular games (`PopularGames`), then
 * a row for each kind of game (`GameShelves`), each scrolling sideways; the whole list follows them.
 */
export async function GamesView({ locale }: { locale: SiteLocale }) {
  const t = HUB_TEXTS[locale]
  const { entries } = await getCatalog()
  const games = entries.map((entry) => ({ ...indexEntry(entry), credits: indexCredits(entry), props: catalogCardProps(entry, locale) }))

  // The page keeps its whole height (the consent banner floats over it) and starts at the top of the window: the backdrop of its header runs under the navbar
  return (
    <GameSearch games={games}>
      <div className="flex min-h-svh flex-col">
        <main className="flex-1">
          <ListPageHeader title={t.games.title} tab searchScreen className="max-w-none">
            <HeroSearch />
          </ListPageHeader>
          <GamesPhoneSearch />

          {/* Like a streaming app's shelves: the most popular games first, then a row for each kind of game, each scrolling sideways past the edges; a search or a filter leaves its results alone */}
          <BrowseRows>
            <GamesOpenTables />
            <PopularGames games={games} locale={locale} />
            <GameShelves games={games} locale={locale} />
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
