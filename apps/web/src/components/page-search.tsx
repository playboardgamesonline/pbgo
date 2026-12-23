"use client"

import { useState, type ReactNode } from "react"

import { MAX_QUERY_LENGTH } from "@pbgo/catalog/filter"
import { FilterRow } from "@pbgo/ui/platform/filter-pill"
import { SearchField } from "@pbgo/ui/platform/search-field"
import { prefersReducedMotion } from "@pbgo/ui/reduced-motion"
import { PhoneSearch } from "@/components/phone-search"
import { useHubTexts } from "@/lib/i18n/site-locale"

/**
 * The search of a page of the navbar that lists something, on one line as wide as the list under it: the field, which takes the room that is left, then the filters of the page as pills (`filters`),
 * which go under the field where the window is too narrow for both (under `lg`). It is the same for the games, the tables and the tournaments, which differ by what they search (`label`, and
 * `placeholder`, which says it) and by their filters. The page owns the text (`query`) and the list, which follows it as it is typed: Enter only takes the visitor down to the results (`#results`).
 */
export function PageSearch({
  label,
  placeholder,
  query,
  onQueryChange,
  onSearch,
  filters,
}: {
  /** What a screen reader hears of the search and of the field: "Search games". */
  label: string
  /** What the field says while it is empty: "Search games...". */
  placeholder: string
  query: string
  onQueryChange: (query: string) => void
  /** Enter in the field, before the page goes down to the results. */
  onSearch?: () => void
  /** The filters of the page, as pills (`FilterPill`, `FilterToggle`). */
  filters?: ReactNode
}) {
  const words = useHubTexts()
  return (
    <div className="flex w-full flex-col gap-3 text-start lg:flex-row lg:items-center">
      <SearchField
        aria-label={label}
        placeholder={placeholder}
        value={query}
        onValueChange={onQueryChange}
        clearLabel={words.search.clear}
        maxLength={MAX_QUERY_LENGTH}
        className="max-lg:flex-none"
        onSearch={() => {
          onSearch?.()
          document.getElementById("results")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" })
        }}
      />
      {filters && <FilterRow aria-label={words.filters.filters}>{filters}</FilterRow>}
    </div>
  )
}

/**
 * The search of a page whose list is not there yet (the tables, the tournaments): the bar of its tab with the text the visitor types, which it keeps, and no filters until the list has some. The page that
 * lists them takes the text, and gives its filters, in its place.
 */
export function ListSearch({ label, placeholder }: { label: string; placeholder: string }) {
  const [query, setQuery] = useState("")
  return (
    <>
      <PageSearch label={label} placeholder={placeholder} query={query} onQueryChange={setQuery} />
      {/* On a member's phone, the same search as a screen of its own, opened from the top row (`PhoneSearch`): it finds nothing yet, like the page */}
      <PhoneSearch label={label} placeholder={placeholder} query={query} onQueryChange={setQuery} />
    </>
  )
}
