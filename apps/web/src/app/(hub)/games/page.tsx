import type { Metadata } from "next"

import { indexEntry } from "@pbgo/catalog/filter"
import { getCatalog } from "@pbgo/catalog/server"
import { GameList, ResultsHeading } from "@/components/game-list"
import { GameSearch } from "@/components/game-search"
import { HeroSearch } from "@/components/hero-search"
import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"
import { SortGames } from "@/components/sort-games"
import { catalogCardProps } from "@/lib/game-card-props"

export const metadata: Metadata = {
  title: "Games",
  description: "Every board and card game of Play Board Games Online, the ones to play now and the ones to come. Filter them by players, duration and age.",
  alternates: { canonical: "/games" },
}

/**
 * Every game of the catalog in one list, the ones to play now first, then the ones to come, each group in the order of the Studio, its hotness (docs/catalog.md): the list
 * the home used to be. The search bar above it (`HeroSearch`, with its filters) filters it as the visitor types and picks, and the menu over the cards (`SortGames`)
 * orders it (Trending, the catalog's own order, A–Z or Newest), in the browser, on the index that the page sends with the cards (`GameSearch`), so the page stays
 * static and its HTML lists every game. The picks and the order are in the address, so a link opens the list as it was left; the text of the search is not.
 * The home links here from its "Popular games" ("See all").
 */
export default async function GamesPage() {
  const { entries } = await getCatalog()
  const games = entries.map((entry) => ({ ...indexEntry(entry), props: catalogCardProps(entry) }))

  // The page ends above the consent banner (`--consent-h`, 0px without one) and starts at the top of the window: the backdrop of its header runs under the navbar
  return (
    <GameSearch games={games}>
      <div className="flex min-h-svh flex-col">
        <main className="flex-1">
          <ListPageHeader title="Games" searchClassName="max-w-hero-bar">
            <HeroSearch />
          </ListPageHeader>

          <section id="results" aria-label="Games" className="w-full scroll-mt-navbar px-gutter pt-10 pb-section">
            <div className="mb-4 flex items-end justify-between gap-4">
              <ResultsHeading />
              <SortGames />
            </div>
            <GameList />
          </section>
        </main>

        <SiteFooter />
      </div>
    </GameSearch>
  )
}
