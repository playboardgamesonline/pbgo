"use client"

import { searchAsCategory } from "@pbgo/catalog/filter"
import { useGameSearch } from "@/components/game-search"
import { GameSearchBox } from "@/components/game-search-box"
import { SearchFilters } from "@/components/search-filters"
import { prefersReducedMotion } from "@pbgo/ui/reduced-motion"

/**
 * The search bar of `/games`, the same box as the home's (`GameSearchBox`): the field, then the filters at the left of its second line, the category first (`SearchFilters`), and the "Search"
 * button at the right; a text sent that is the name of a category becomes that category (`searchAsCategory`). It types and picks into the search of the page (`GameSearch`), and the list under it follows what is typed and picked; the button, Enter or the magnifier take the
 * visitor down to the results (`#results`). It suggests nothing: the list under it is what the text finds.
 */
export function HeroSearch({ label = "Search games", placeholder = "Search games, designers, publishers..." }: { label?: string; placeholder?: string }) {
  const { categories, filter, pick, setQuery } = useGameSearch()

  return (
    <GameSearchBox
      label={label}
      placeholder={placeholder}
      query={filter.query}
      onQueryChange={setQuery}
      filters={<SearchFilters />}
      onSearch={() => {
        // "party" sent is the Party category, as from the home
        const sent = searchAsCategory(filter, categories)
        if (sent !== filter) pick(sent)
        document.getElementById("results")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" })
      }}
    />
  )
}
