"use client"

import type { ComponentProps } from "react"
import { MAX_QUERY_LENGTH } from "@pbgo/catalog/filter"
import { FilterBar, FilterButton, FilterCount, FilterSubmit } from "@pbgo/ui/platform/filter-bar"
import { SearchField } from "@pbgo/ui/platform/search-field"
import { prefersReducedMotion } from "@pbgo/ui/reduced-motion"
import { ListFilterSegments, type ListFilter } from "@/components/list-filters"
import { useHubTexts } from "@/lib/i18n/site-locale"

/** Takes the visitor down to what the page lists. The page stays where it is when the results already start in the top half of the window, right under the bar, which a scroll would cut behind the navbar. */
export function scrollToResults() {
  const results = document.getElementById("results")
  if (!results) return
  const { top } = results.getBoundingClientRect()
  if (top >= 0 && top < window.innerHeight / 2) return
  results.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" })
}

/**
 * The search of a page of the navbar that lists something, one capsule in the middle of the page with air over it: the field, which takes the room that is left, then the filters of the page (`filters`), as segments and
 * behind a round button where the window has the room, and behind the round button alone on a phone, which opens them in a sheet that the page draws beside this (`onOpenFilters`). It is the same for the games and the
 * tables, which differ by what they search (`label`, and `placeholder`, which says it) and by their filters. The page owns the text (`query`) and the
 * filters, and nothing it lists follows them: the search is launched (`onSearch`) by Enter, by the "Search" button at the end or by the one at the foot of a panel.
 */
export function PageSearch({
  label,
  placeholder,
  query,
  onQueryChange,
  onSearch,
  filters,
  onClearAll,
  showLabel,
  onOpenFilters,
  field,
}: {
  /** What a screen reader hears of the search and of the field: "Search games". */
  label: string
  /** What the field says while it is empty: "Search games...". */
  placeholder: string
  query: string
  onQueryChange: (query: string) => void
  /** Sends the search: Enter in the field, the "Search" button or the button at the foot of a panel. */
  onSearch: () => void
  /** The filters of the page: none while there is nothing to narrow. */
  filters: readonly ListFilter[]
  onClearAll: () => void
  /** What the button at the foot of a panel says: "Show 12 games". */
  showLabel: string
  /** Opens the sheet of the filters, on a phone. */
  onOpenFilters: () => void
  /** What the field is more than a field: the combobox of its suggestions. */
  field?: Partial<ComponentProps<typeof SearchField>>
}) {
  const words = useHubTexts()
  return (
    <FilterBar className="mx-auto max-w-280 text-start">
      <SearchField
        bare
        name={words.search.name}
        aria-label={label}
        placeholder={placeholder}
        value={query}
        onValueChange={onQueryChange}
        clearLabel={words.search.clear}
        maxLength={MAX_QUERY_LENGTH}
        className="md:h-full md:pl-6"
        onSearch={onSearch}
        {...field}
      />
      <ListFilterSegments filters={filters} onClearAll={onClearAll} onShow={onSearch} showLabel={showLabel} />
      {filters.length > 0 && (
        <FilterButton aria-label={words.filters.filters} aria-haspopup="dialog" className="md:hidden" onClick={onOpenFilters}>
          <FilterCount count={filters.filter((filter) => filter.value !== undefined).length} />
        </FilterButton>
      )}
      <FilterSubmit className="max-md:hidden" onClick={onSearch}>
        {words.search.submit}
      </FilterSubmit>
    </FilterBar>
  )
}
