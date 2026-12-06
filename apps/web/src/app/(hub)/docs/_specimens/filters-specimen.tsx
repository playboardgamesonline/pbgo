"use client"

import { useState } from "react"

import { DEFAULT_FILTER, type GameFilter } from "@pbgo/catalog/filter"
import { SearchBar, SearchBarAction, SearchBarClear, SearchBarField, SearchBarFooter, SearchBarInput, SearchBarSubmit } from "@pbgo/ui/platform/search-bar"
import { InlineFilters } from "@/components/search-filters"
import { SAMPLE_CATEGORIES } from "./sample-categories"

/**
 * The search with its filters as the home and `/games` draw it (a `box` bar: the field, then `InlineFilters` on its second line as pills, the category first, and the big Search button at its right across both lines: the same
 * components), on picks of its own: the stepper steps, the slider slides, the bars fill, the category list and the age menu open, and nothing is filtered. With `picked` it starts with a text and a pick of each kind.
 */
export function FiltersSpecimen({ picked = false }: { picked?: boolean }) {
  const [filter, setFilter] = useState<GameFilter>(
    picked ? { ...DEFAULT_FILTER, categories: ["Cooperation", "Deduction", "Hidden role", "Strategy", "Take that"], players: 6, duration: 30, complexity: 2, age: 10 } : DEFAULT_FILTER,
  )
  return (
    <SearchBar layout="box" method="dialog" aria-label="Search the games" send={<SearchBarAction />}>
      <SearchBarField>
        <SearchBarSubmit aria-label="Search" />
        <SearchBarInput aria-label="Search a game" placeholder="Search a game" defaultValue={picked ? "Flip" : undefined} />
        {picked && <SearchBarClear aria-label="Clear the search" />}
      </SearchBarField>
      <SearchBarFooter>
        <InlineFilters categories={SAMPLE_CATEGORIES} filter={filter} onFilterChange={setFilter} />
      </SearchBarFooter>
    </SearchBar>
  )
}
