"use client"

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react"
import { flushSync } from "react-dom"

import { useSearchReport } from "@pbgo/analytics/client"
import {
  categoriesOf,
  countFilters,
  DEFAULT_SORT,
  filterFromParams,
  filterGames,
  filterToParams,
  MAX_QUERY_LENGTH,
  NO_FILTER,
  sortFromParams,
  sortGames,
  sortToParams,
  type GameFilter,
  type GameIndex,
  type GameSort,
} from "@pbgo/catalog/filter"
import { shelfOfQuery } from "@pbgo/catalog/shelves"
import type { GameCardProps } from "@pbgo/ui/platform/game-card"
import { prefersReducedMotion } from "@pbgo/ui/reduced-motion"

/** A game as the list holds it: what the search reads of it (`GameIndex`) beside the props of its card. */
export type SearchedGame = GameIndex & { props: GameCardProps }

type GameSearchValue = {
  /** Every game of the catalog, in the order of the catalog. */
  games: readonly SearchedGame[]
  filter: GameFilter
  /** The order the games are listed in, one of `SORTS`: Trending, the order of the catalog, until the visitor (or the address) says another. */
  sort: GameSort
  /** The games that match `filter`, in the order of `sort`. */
  shown: SearchedGame[]
  /** Ends the search: the page as it opens, every game under its rows. */
  reset: () => void
  /** Changes the order of the list. It is written into the address, in place, with the picks. */
  setSort: (next: GameSort) => void
}

const GameSearchContext = createContext<GameSearchValue | null>(null)

// The query string of the address is the state of the search: a search that is sent and an order that is picked write it, and the back button reads it back. The home is static, so the server does not know it: the
// server and the first render of the browser both see none (`getServerSnapshot`), which keeps the hydration whole, and the list opens on the search of the link right after.
const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("popstate", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("popstate", listener)
  }
}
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

/** The page of the shelf that a text alone names ("party games" is `/games/party`), if it does: words that name a kind of game, not words to find in the names. */
export function shelfOfSearch(filter: GameFilter): string | undefined {
  const shelf = countFilters({ ...filter, query: "" }) === 0 ? shelfOfQuery(filter.query) : undefined
  return shelf && `/games/${shelf.slug}`
}

/** Writes a search and its order into the address of the page: as a new step of the history, which the back button undoes, or in place. */
function writeAddress(filter: GameFilter, sort: GameSort, inPlace: boolean) {
  const url = new URL(window.location.href)
  url.search = sortToParams(sort, searchParamsOf(filter)).toString()
  if (url.href === window.location.href) return
  window.history[inPlace ? "replaceState" : "pushState"](null, "", url)
  for (const listener of listeners) listener()
}

/** Takes the visitor to what the page lists. The page stays where it is when the results already start in the top half of the window. */
function scrollToResults() {
  const results = document.getElementById("results")
  if (!results) return
  const { top } = results.getBoundingClientRect()
  if (top >= 0 && top < window.innerHeight / 2) return
  results.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" })
}

/** The list that is on screen, for the window of the search, which the navbar mounts above every page: the search it shows and the way to show another. */
type SearchedPage = { filter: GameFilter; show: (search: GameFilter, inPlace: boolean) => void }
let page: SearchedPage | null = null

/** The list of `/games` while the visitor is on it, else null: a search is then sent to that page. */
export const searchedPage = (): SearchedPage | null => page

/**
 * The search of the hub's list of games (`/games`): the text and the picks (categories, number of players, duration, complexity, age) that were sent, and the order (`sort`, which a visitor changes with `SortGames`), shared by what the page draws: the list
 * (`GameList`: the cards of the games that match, in the order asked for, Trending to begin with), its heading and the rows that come first while nothing is searched (`BrowseRows`). A search is written in the window of the navbar (`SiteSearch`), which finds this page through `searchedPage`.
 * The rules are `@pbgo/catalog/filter`'s; this holds the state. It all happens in the browser on the index that the page sends with the cards, so nothing is asked of the server, the page stays static, and its HTML lists every game. The children are the page's own markup and stay
 * server-rendered: only the components that read the search draw again when it changes.
 * The text, the picks and the order are in the address of the page (`?q=azul&category=Cards&players=6&duration=30&complexity=2&age=10&sort=name`, each left out until it is asked), so that a link opens the list as it was left, the back button undoes a search, and a search sent
 * from another page leads here. The address goes to analytics with every event, so the text is scrubbed from it there (`scrub.ts`): what a visitor types is theirs. See docs/catalog.md.
 */
export function GameSearch({ games, children }: { games: readonly SearchedGame[]; children: ReactNode }) {
  const search = useSyncExternalStore(subscribe, readSearch, readNoSearch)
  const categories = useMemo(() => categoriesOf(games), [games])
  const params = new URLSearchParams(search)
  const filter = { ...filterFromParams(params, categories), query: (params.get("q") ?? "").slice(0, MAX_QUERY_LENGTH) }
  const sort = sortFromParams(params)
  const shown = sortGames(filterGames(games, filter), sort)

  // A search that was sent, or an order, is counted once it has stood for a second: whether a text was typed, how many picks are on and how many games are left, never the text. A list nobody has touched is not a search
  const withText = filter.query.trim() !== ""
  const filters = countFilters(filter)
  const asked = withText || filters > 0 || sort !== DEFAULT_SORT
  useSearchReport(asked ? { list: "games", with_text: withText, filters, sort } : null, shown.length)

  useEffect(() => {
    page = {
      filter,
      show: (next, inPlace) => {
        // Drawn before the page goes to the results: they take the place of the rows
        flushSync(() => writeAddress(next, sort, inPlace))
        scrollToResults()
      },
    }
    return () => {
      page = null
    }
  })

  return (
    <GameSearchContext.Provider value={{ games, filter, sort, shown, reset: () => writeAddress(NO_FILTER, sort, false), setSort: (next) => writeAddress(filter, next, true) }}>
      {children}
    </GameSearchContext.Provider>
  )
}

/** The search of the home, for the components that draw it: they sit inside `GameSearch`. */
export function useGameSearch() {
  const value = useContext(GameSearchContext)
  if (value === null) throw new Error("useGameSearch() must be used inside <GameSearch>")
  return value
}
