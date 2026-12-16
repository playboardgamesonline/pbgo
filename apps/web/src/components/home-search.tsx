"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { NO_FILTER, countFilters, searchAsCategory, type GameFilter } from "@pbgo/catalog/filter"
import { shelfOfQuery } from "@pbgo/catalog/shelves"
import { searchParamsOf } from "@/components/game-search"
import { GameSearchBox, type SuggestedGame } from "@/components/game-search-box"
import { InlineFilters } from "@/components/search-filters"
import { useHrefIn, useHubTexts } from "@/lib/i18n/site-locale"

/**
 * The search of the public home, a real search of the whole catalog (`GameSearchBox`): the field, which suggests the games its text finds (a press on one opens its page), then, on the second line
 * of the box, the filters at the left, the categories first, then the players, the duration, the complexity and the age (`InlineFilters`), and the "Search" button at the right. Nothing under it
 * moves while the visitor types or picks: the search is sent by the button, Enter or the magnifier, and takes them to its results, `/games` with the text and the picks in its address
 * (`searchParamsOf`; a text alone that names a shelf of the home leads to its page, `/games/party` (`shelfOfQuery`), and a text that is the name of a category is sent as that category, `searchAsCategory`; the text is scrubbed from the analytics, `scrub.ts`), where the same bar goes on filtering the list. A search with nothing typed or picked opens the whole list.
 * `games` are every game of the catalog in its order, for the suggestions; `categories` the ones they have (`categoriesOf`).
 */
export function HomeSearch({ games, categories }: { games: readonly SuggestedGame[]; categories: readonly string[] }) {
  const router = useRouter()
  const [filter, setFilter] = useState<GameFilter>(NO_FILTER)
  const t = useHubTexts()
  const hrefIn = useHrefIn()

  return (
    <GameSearchBox
      label={t.search.label}
      placeholder={t.search.placeholder}
      query={filter.query}
      onQueryChange={(query) => setFilter({ ...filter, query })}
      suggestions={games}
      filters={<InlineFilters categories={categories} filter={filter} onFilterChange={setFilter} />}
      onSearch={() => {
        // "party games" alone is the page of its shelf, "deduction" the Deduction category: words that name a kind of game, not words to find in the names
        const shelf = countFilters({ ...filter, query: "" }) === 0 ? shelfOfQuery(filter.query) : undefined
        if (shelf) return router.push(hrefIn(`/games/${shelf.slug}`))
        const params = searchParamsOf(searchAsCategory(filter, categories)).toString()
        router.push(hrefIn(params === "" ? "/games" : `/games?${params}`))
      }}
    />
  )
}
