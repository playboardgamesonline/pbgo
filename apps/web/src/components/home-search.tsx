"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { NO_FILTER, countFilters, filterGames, searchAsCategory, type GameFilter } from "@pbgo/catalog/filter"
import { useGameFilters } from "@/components/game-filters"
import { searchParamsOf, shelfOfSearch } from "@/components/game-search"
import { GameSearchBar, type SuggestedGame } from "@/components/game-search-bar"
import { ListFilterSheet } from "@/components/list-filters"
import { useHrefIn } from "@/lib/i18n/site-locale"

/**
 * The search of the public home, a real search of the whole catalog in the bar of `/games` (`GameSearchBar`). Sending it takes the visitor to its results, `/games` with the text and the picks in its address
 * (`searchParamsOf`; a text alone that names a shelf of the home leads to its page, `/games/party` (`shelfOfSearch`), and a text that is the name of a category is sent as that category, `searchAsCategory`; the text is
 * scrubbed from the analytics, `scrub.ts`). A search with nothing typed or picked opens the whole list.
 * `games` are every game of the catalog in its order; `categories` the ones they have (`categoriesOf`).
 */
export function HomeSearch({ games, categories }: { games: readonly SuggestedGame[]; categories: readonly string[] }) {
  const router = useRouter()
  const [filter, setFilter] = useState<GameFilter>(NO_FILTER)
  const [sheet, setSheet] = useState(false)
  const hrefIn = useHrefIn()
  const { filters, clearAll, showLabel } = useGameFilters({ categories, filter, pick: setFilter, found: filterGames(games, filter).length })

  // A press outside the bar, or a sheet that is closed, keeps the text alone
  const dismiss = () => setFilter((now) => (countFilters(now) === 0 ? now : { ...NO_FILTER, query: now.query }))

  function send(search = filter) {
    const params = searchParamsOf(searchAsCategory(search, categories)).toString()
    router.push(hrefIn(shelfOfSearch(search) ?? (params === "" ? "/games" : `/games?${params}`)))
  }

  return (
    <>
      <GameSearchBar games={games} categories={categories} filter={filter} onChange={setFilter} onSend={send} onDismiss={dismiss} onOpenFilters={() => setSheet(true)} />
      <ListFilterSheet open={sheet} onClose={() => {
          setSheet(false)
          dismiss()
        }} onShow={() => send()} filters={filters} onClearAll={clearAll} showLabel={showLabel} />
    </>
  )
}
