"use client"

import type { ReactNode } from "react"

import { countFilters } from "@pbgo/catalog/filter"
import { useGameSearch } from "@/components/game-search"

/** Whether the page shows a search: its results alone, without its top and its rows. */
function useSearching(): boolean {
  const { filter } = useGameSearch()
  return filter.query.trim() !== "" || countFilters(filter) > 0
}

/** What `/games` opens on (the new games, the Top 10, the shelves and what is between them), drawn until the visitor sends a search, which shows its results alone. It is rendered on the server. */
export function BrowseRows({ children }: { children: ReactNode }) {
  return useSearching() ? null : children
}

/** What only a search has: the head of the page, whose place the new games take otherwise. */
export function SearchedHead({ children }: { children: ReactNode }) {
  return useSearching() ? children : null
}
