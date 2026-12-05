"use client"

import { useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"

import { FilterHorizontalIcon } from "@hugeicons/core-free-icons"
import { MAX_QUERY_LENGTH, NO_FILTER, countFilters, type GameFilter } from "@pbgo/catalog/filter"
import { Button } from "@pbgo/ui/platform/button"
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@pbgo/ui/platform/popover"
import { SearchBar, SearchBarClear, SearchBarField, SearchBarInput, SearchBarSegment, SearchBarSubmit } from "@pbgo/ui/platform/search-bar"
import { searchParamsOf } from "@/components/game-search"
import { CategoryFilter, MoreFilters } from "@/components/search-filters"

/** What the filters segment says: how many of the four filters of the panel are set, or nothing. The categories have a segment of their own. */
function filtersText(filter: GameFilter): { value: string; idle: boolean } {
  const set = countFilters({ ...filter, categories: [] })
  return set === 0 ? { value: "Filters", idle: true } : { value: set === 1 ? "1 filter" : `${set} filters`, idle: false }
}

/**
 * The search bar of the public home, a real search of the whole catalog: everything is in the one glass bar, the field, the categories (`CategoryFilter`), the other filters in a panel that a segment of
 * the bar opens (`MoreFilters`: players, duration, complexity, age) and, at its end, the "Search" button. Nothing under it moves while the visitor types or picks: the search is sent by the button, Enter or
 * the magnifier, and takes them to the results, `/games` with the text and the picks in its address (`searchParamsOf`; the text is scrubbed from the analytics, `scrub.ts`), where the same bar filters the list
 * as they go. A search with nothing typed or picked opens the whole list. `categories` are the ones the catalog's games have (`categoriesOf`).
 */
export function HomeSearch({ categories }: { categories: readonly string[] }) {
  const router = useRouter()
  const field = useRef<HTMLInputElement>(null)
  const panelTitle = useId()
  const [filter, setFilter] = useState<GameFilter>(NO_FILTER)
  const filters = filtersText(filter)

  return (
    <SearchBar
      aria-label="Search games"
      onSubmit={(event) => {
        event.preventDefault()
        const params = searchParamsOf(filter).toString()
        router.push(params === "" ? "/games" : `/games?${params}`)
      }}
    >
      <SearchBarField>
        <SearchBarSubmit aria-label="Search" />
        <SearchBarInput
          ref={field}
          value={filter.query}
          onChange={(event) => setFilter({ ...filter, query: event.target.value })}
          aria-label="Search games"
          placeholder="Search games, designers, publishers..."
          maxLength={MAX_QUERY_LENGTH}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        {filter.query !== "" && (
          <SearchBarClear
            aria-label="Clear the search"
            onClick={() => {
              setFilter({ ...filter, query: "" })
              field.current?.focus()
            }}
          />
        )}
      </SearchBarField>
      <CategoryFilter categories={categories} picked={filter.categories} onPick={(next) => setFilter({ ...filter, categories: next })} />
      <Popover>
        <PopoverTrigger asChild>
          <SearchBarSegment icon={FilterHorizontalIcon} label="Filters" value={filters.value} idle={filters.idle} />
        </PopoverTrigger>
        <PopoverContent aria-labelledby={panelTitle} align="end" className="w-auto gap-0 p-0">
          <PopoverHeader className="pt-2 pr-2 pb-1 pl-4">
            <PopoverTitle id={panelTitle}>Filters</PopoverTitle>
            <Button type="button" variant="ghost" size="sm" disabled={filters.idle} onClick={() => setFilter({ ...NO_FILTER, query: filter.query, categories: filter.categories })}>
              Clear
            </Button>
          </PopoverHeader>
          <MoreFilters filter={filter} onFilterChange={setFilter} className="mt-0 flex-col items-stretch gap-0 pb-2" />
        </PopoverContent>
      </Popover>
      <Button type="submit" size="xl" className="shrink-0 @max-sm:px-4">
        Search
      </Button>
    </SearchBar>
  )
}
