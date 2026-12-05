"use client"

import { createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react"
import { usePathname } from "next/navigation"

import { useSearchReport } from "@pbgo/analytics/client"
import {
  categoriesOf,
  countFilters,
  DEFAULT_SORT,
  filterFromParams,
  filterGames,
  filterToParams,
  MAX_QUERY_LENGTH,
  sortFromParams,
  sortGames,
  sortToParams,
  type GameFilter,
  type GameIndex,
  type GameSort,
} from "@pbgo/catalog/filter"
import type { GameCardProps } from "@pbgo/ui/platform/game-card"

/** A game as the home holds it: what the search reads of it (`GameIndex`) beside the props of its card. */
export type SearchedGame = GameIndex & { props: GameCardProps }

type GameSearchValue = {
  /** Every game of the catalog, in the order of the catalog. */
  games: readonly SearchedGame[]
  /** The categories the games have, by name: what the category filter offers. None when no game has one. */
  categories: readonly string[]
  filter: GameFilter
  /** The order the games are listed in, one of `SORTS`: Trending, the order of the catalog, until the visitor (or the address) says another. */
  sort: GameSort
  /** The games that match `filter`, in the order of `sort`. */
  shown: SearchedGame[]
  /** Types into the search. The text is written into the address, in place, with the picks (`q`, which the analytics never see: `scrub.ts`). */
  setQuery: (query: string) => void
  /** Changes the picks, or puts them all back where they start (`DEFAULT_FILTER`), and leaves the order as it is. The picks are written into the address, in place. */
  pick: (next: GameFilter) => void
  /** Changes the order of the list. It is written into the address, in place, with the picks. */
  setSort: (next: GameSort) => void
}

const GameSearchContext = createContext<GameSearchValue | null>(null)

// The query string of the address, read once the page is in the browser. The home is static, so the server does not know it: the server and the
// first render of the browser both see none (`getServerSnapshot`), which keeps the hydration whole, and the list opens on the picks of the link
// right after. Nothing changes the address under the page (the picks rewrite it, but by then they are in the state), so nothing is subscribed to.
const subscribeToNothing = () => () => {}
const readSearch = () => window.location.search
const readNoSearch = () => ""

/** The parameters of the address of a search: the text first (`q`, when there is one), then the picks (`filterToParams`). The text is scrubbed from every address the analytics see (`scrub.ts`). */
export function searchParamsOf(filter: GameFilter): URLSearchParams {
  const params = new URLSearchParams()
  const text = filter.query.trim()
  if (text !== "") params.set("q", text)
  for (const [name, value] of filterToParams(filter)) params.append(name, value)
  return params
}

/** Writes the text, the picks and the order into the address of the page, in place: the list as the visitor has it is not a page to come back to with the back button. */
function writeAddress(filter: GameFilter, sort: GameSort) {
  try {
    const url = new URL(window.location.href)
    url.search = sortToParams(sort, searchParamsOf(filter)).toString()
    window.history.replaceState(null, "", url)
  } catch {
    // The address is a convenience: a browser can refuse to rewrite it (Safari past 100 calls in 30 s, a page in a sandboxed frame)
  }
}

/**
 * The search of the hub's list of games (`/games`): one state for the text and the picks (categories, number of
 * players, duration, complexity, age) and one for the order (`sort`, which `/games` lets a visitor change: `SortGames`), shared by the search bar
 * in the header (`HeroSearch`, which holds the field and the filters) and by what is under it: the list (`GameList`), which draws the cards of
 * the games that match, in the order asked for (Trending, the order of the catalog, to begin with). The home has its own bar,
 * which sends its visitor here (`HomeSearch`). The rules are `@pbgo/catalog/filter`'s; this holds the state. It all
 * happens in the browser on the index that the page sends with the cards, so nothing is asked of the server, the home stays static, and the
 * HTML of the page lists every game. The children are the page's own markup and stay server-rendered: only the components that read the
 * search draw again when it changes.
 * The text, the picks and the order are in the address of the page (`?q=azul&category=Cards&players=6&duration=30&complexity=2&age=10&sort=name`: the picks start on
 * nothing and the order on Trending, so the list opens with every game, and they are left out until they change), so that a link opens the list as
 * it was left, and the search bar of the home sends its visitor to `/games` with them (`HomeSearch`). The address goes to analytics with every event, so the text is
 * scrubbed from it there (`scrub.ts`): what a visitor types is theirs. See docs/catalog.md.
 */
export function GameSearch({ games, children }: { games: readonly SearchedGame[]; children: ReactNode }) {
  const search = useSyncExternalStore(subscribeToNothing, readSearch, readNoSearch)
  const categories = useMemo(() => categoriesOf(games), [games])
  // What the visitor has changed since the page opened, else what the address holds
  const [edited, setEdited] = useState<GameFilter | null>(null)
  const [editedSort, setEditedSort] = useState<GameSort | null>(null)
  const params = new URLSearchParams(search)
  const filter = edited ?? { ...filterFromParams(params, categories), query: (params.get("q") ?? "").slice(0, MAX_QUERY_LENGTH) }
  const sort = editedSort ?? sortFromParams(params)
  const shown = sortGames(filterGames(games, filter), sort)

  // A search, a pick or an order that stopped for a second is counted: whether a text was typed, how many picks are on and how many games are left, never the text. A list nobody has touched is not a search
  const pathname = usePathname()
  const withText = filter.query.trim() !== ""
  const filters = countFilters(filter)
  const asked = withText || filters > 0 || sort !== DEFAULT_SORT
  useSearchReport(asked ? { list: pathname === "/" ? "home" : "games", with_text: withText, filters, sort } : null, shown.length)

  function setQuery(query: string) {
    const next = { ...filter, query }
    setEdited(next)
    writeAddress(next, sort)
  }

  function pick(next: GameFilter) {
    setEdited(next)
    writeAddress(next, sort)
  }

  function setSort(next: GameSort) {
    setEditedSort(next)
    writeAddress(filter, next)
  }

  return (
    <GameSearchContext.Provider value={{ games, categories, filter, sort, shown, setQuery, pick, setSort }}>{children}</GameSearchContext.Provider>
  )
}

/** The search of the home, for the components that draw it: they sit inside `GameSearch`. */
export function useGameSearch() {
  const value = useContext(GameSearchContext)
  if (value === null) throw new Error("useGameSearch() must be used inside <GameSearch>")
  return value
}
