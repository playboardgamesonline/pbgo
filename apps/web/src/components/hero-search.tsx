"use client"

import { searchAsCategory } from "@pbgo/catalog/filter"
import { useGameSearch } from "@/components/game-search"
import { useGameFilters } from "@/components/game-filters"
import { PageSearch } from "@/components/page-search"
import { useHubTexts } from "@/lib/i18n/site-locale"

/**
 * The search of `/games`: the field and its filters in one bar (`PageSearch`, `useGameFilters`). It types and picks into the search of the page (`GameSearch`), and the list under it
 * follows at once. Enter and the "Search" button take the visitor down to the results, and a text sent that is the name of a category becomes that category (`searchAsCategory`), as from the home.
 */
export function HeroSearch() {
  const { categories, filter, pick, setQuery, shown } = useGameSearch()
  const { filters, clearAll, showLabel } = useGameFilters({ categories, filter, pick, found: shown.length })
  const t = useHubTexts().search
  return (
    <PageSearch
      label={t.label}
      placeholder={t.placeholder}
      query={filter.query}
      onQueryChange={setQuery}
      filters={filters}
      onClearAll={clearAll}
      showLabel={showLabel}
      onSearch={() => {
        const sent = searchAsCategory(filter, categories)
        if (sent !== filter) pick(sent)
      }}
    />
  )
}
