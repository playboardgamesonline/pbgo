"use client"

import { countFilters, isFiltered } from "@pbgo/catalog/filter"
import { Button } from "@pbgo/ui/platform/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { GameCard } from "@pbgo/ui/platform/game-card"
import { useGameSearch } from "@/components/game-search"
import { useHubTexts } from "@/lib/i18n/site-locale"

// The platform speaks English (a game's own pages are localized by the game)

/** "31 games", or "5 of 31 games" once the list is cut. */

/**
 * The hub's list of games: the cards of the games that match the search bar of the home (`HeroSearch`: its text and its filters, held by
 * `GameSearch`), in the order asked for (`SortGames` on `/games`: Trending, the order of the catalog, until a visitor picks another), or "No game
 * matches" with a button that clears the search when none does. The count is for
 * screen readers (`role="status"`, so a change is announced): the cards are the answer for everyone else. The rules are
 * `@pbgo/catalog/filter`'s and this draws them. See docs/catalog.md.
 */
export function GameList() {
  const { games, shown, reset } = useGameSearch()
  const t = useHubTexts()

  // `data-game` only on the live games: analytics counts the games opened from the hub, and a game to come is not one
  return (
    <>
      <p role="status" className="sr-only">
        {t.list.count(shown.length, games.length)}
      </p>

      {shown.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {shown.map(({ slug, live, props }) => (
            <GameCard key={slug} {...props} data-game={live ? slug : undefined} />
          ))}
        </div>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t.list.noMatch}</EmptyTitle>
            <EmptyDescription>{t.list.noMatchHint}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={reset}>
              {t.list.reset}
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </>
  )
}

/**
 * What the list of `/games` is, at the left of its sort menu: "All games" and their number while there is no search, else the page of results of a search, "Results for “azul”"
 * (or "Results" for picks alone) with how many games match and how many filters are on ("5 games · 2 filters"), and a button that ends the search ("Clear"). It is where the search of the home lands.
 */
export function ResultsHeading() {
  const { games, shown, filter, reset } = useGameSearch()
  const t = useHubTexts()
  const text = filter.query.trim()
  const filters = countFilters({ ...filter, query: "" })
  const searched = isFiltered(filter)
  const count = t.list.games(shown.length)
  return (
    <div className="flex min-w-0 flex-col">
      <h2 className="truncate font-heading text-lg text-foreground">{searched ? (text !== "" ? t.list.resultsFor(text) : t.list.results) : t.list.allGames}</h2>
      <p className="text-sm text-muted-foreground tabular-nums">
        {searched ? [count, filters > 0 && t.list.filtersCount(filters)].filter(Boolean).join(" · ") : t.list.count(games.length, games.length)}
        {searched && shown.length > 0 && (
          <>
            {" · "}
            <button type="button" onClick={reset} className="rounded-sm text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30">
              {t.filters.clear}
            </button>
          </>
        )}
      </p>
    </div>
  )
}
