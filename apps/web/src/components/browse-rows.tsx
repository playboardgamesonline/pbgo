"use client"

import type { ReactNode } from "react"

import { countFilters } from "@pbgo/catalog/filter"
import { useGameSearch } from "@/components/game-search"

/** The rows of `/games` (the most popular games, then the shelves), drawn while the visitor neither types nor picks: a search shows its results alone. The rows themselves are rendered on the server. */
export function BrowseRows({ children }: { children: ReactNode }) {
  const { filter } = useGameSearch()
  if (filter.query.trim() !== "" || countFilters(filter) > 0) return null
  return children
}
