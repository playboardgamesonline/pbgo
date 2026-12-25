"use client"

import { MAX_QUERY_LENGTH } from "@pbgo/catalog/filter"
import { FilterBar, FilterButton, FilterCount } from "@pbgo/ui/platform/filter-bar"
import { SearchField } from "@pbgo/ui/platform/search-field"
import { prefersReducedMotion } from "@pbgo/ui/reduced-motion"
import { ListFilterSegments, type ListFilter } from "@/components/list-filters"
import { openPhoneFilters } from "@/components/phone-search"
import { useHubTexts } from "@/lib/i18n/site-locale"

/** Takes the visitor down to what the page lists. */
export function scrollToResults() {
  document.getElementById("results")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" })
}

/**
 * The search of a page of the navbar that lists something, one capsule in the middle of the page with air over it: the field, which takes the room that is left, then the filters of the page (`filters`), as segments and
 * behind a round button where the window has the room, and behind the round button alone on a phone, which opens them in a sheet (`PhoneSearch`, which the page draws beside this). It is the same for the games and the
 * tables, which differ by what they search (`label`, and `placeholder`, which says it) and by their filters. The page owns the text (`query`) and the list, which follows it as it is typed: Enter only takes the
 * visitor down to the results (`#results`).
 */
export function PageSearch({
  label,
  placeholder,
  query,
  onQueryChange,
  onSearch,
  filters,
  onClearAll,
}: {
  /** What a screen reader hears of the search and of the field: "Search games". */
  label: string
  /** What the field says while it is empty: "Search games...". */
  placeholder: string
  query: string
  onQueryChange: (query: string) => void
  /** Enter in the field, before the page goes down to the results. */
  onSearch?: () => void
  /** The filters of the page: none while there is nothing to narrow. */
  filters: readonly ListFilter[]
  onClearAll: () => void
}) {
  const words = useHubTexts()
  return (
    <FilterBar className="mx-auto max-w-280 text-start">
      <SearchField
        bare
        aria-label={label}
        placeholder={placeholder}
        value={query}
        onValueChange={onQueryChange}
        clearLabel={words.search.clear}
        maxLength={MAX_QUERY_LENGTH}
        className="md:h-full md:pl-6"
        onSearch={() => {
          onSearch?.()
          scrollToResults()
        }}
      />
      <ListFilterSegments filters={filters} onClearAll={onClearAll} />
      {filters.length > 0 && (
        <FilterButton aria-label={words.filters.filters} aria-haspopup="dialog" className="md:hidden" onClick={openPhoneFilters}>
          <FilterCount count={filters.filter((filter) => filter.value !== undefined).length} />
        </FilterButton>
      )}
    </FilterBar>
  )
}
