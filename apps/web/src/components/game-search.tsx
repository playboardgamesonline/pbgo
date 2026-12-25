"use client"

import { createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { usePathname, useRouter } from "next/navigation"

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
  searchAsCategory,
  sortFromParams,
  sortGames,
  sortToParams,
  type GameFilter,
  type GameIndex,
  type GameSort,
} from "@pbgo/catalog/filter"
import type { GameCredits } from "@pbgo/catalog/credits"
import { shelfOfQuery } from "@pbgo/catalog/shelves"
import type { GameCardProps } from "@pbgo/ui/platform/game-card"
import { scrollToResults } from "@/components/page-search"
import { useHrefIn } from "@/lib/i18n/site-locale"

/** A game as the home holds it: what the search reads of it (`GameIndex`) beside the props of its card. */
export type SearchedGame = GameIndex & { credits: GameCredits; props: GameCardProps }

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
  /** What the bar holds: the text and the picks that are not sent yet, the search on the page to begin with. Nothing on the page follows them. */
  draft: GameFilter
  /** Types or picks in the bar. */
  setDraft: (next: GameFilter) => void
  /** Sends what the bar holds: the list becomes its results. `inPlace`: the search takes the place of the current step of the history (a phone's search screen), instead of a new one that the back button undoes. `search`: sends that one in place of what the bar holds (a name that was suggested). */
  send: (inPlace?: boolean, search?: GameFilter) => void
  /** Drops the picks that were not sent, and keeps the text. */
  dismiss: () => void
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

/**
 * The search of the hub's list of games (`/games`): the text and the picks (categories, number of
 * players, duration, complexity, age) that were sent (`filter`), the ones the bar holds and that wait for the visitor to send them (`draft`), and the order (`sort`, which `/games` lets a visitor change: `SortGames`), shared by the search bar
 * in the header (`HeroSearch`, which holds the field and the filters, and changes nothing on the page until it is sent) and by what is under it: the list (`GameList`), which draws the cards of
 * the games that match, in the order asked for (Trending, the order of the catalog, to begin with). The home has its own bar,
 * which sends its visitor here (`HomeSearch`). The rules are `@pbgo/catalog/filter`'s; this holds the state. It all
 * happens in the browser on the index that the page sends with the cards, so nothing is asked of the server, the home stays static, and the
 * HTML of the page lists every game. The children are the page's own markup and stay server-rendered: only the components that read the
 * search draw again when it changes.
 * The text, the picks and the order are in the address of the page (`?q=azul&category=Cards&players=6&duration=30&complexity=2&age=10&sort=name`: the picks start on
 * nothing and the order on Trending, so the list opens with every game, and they are left out until they change), so that a link opens the list as
 * it was left, the back button undoes a search, and the search bar of the home sends its visitor to `/games` with them (`HomeSearch`). The address goes to analytics with every event, so the text is
 * scrubbed from it there (`scrub.ts`): what a visitor types is theirs. See docs/catalog.md.
 */
export function GameSearch({ games, children }: { games: readonly SearchedGame[]; children: ReactNode }) {
  const search = useSyncExternalStore(subscribe, readSearch, readNoSearch)
  const router = useRouter()
  const hrefIn = useHrefIn()
  const categories = useMemo(() => categoriesOf(games), [games])
  const params = new URLSearchParams(search)
  const filter = { ...filterFromParams(params, categories), query: (params.get("q") ?? "").slice(0, MAX_QUERY_LENGTH) }
  const sort = sortFromParams(params)
  // What the bar holds is kept with the search it was typed over: another search, sent or gone back to, starts it again
  const over = searchParamsOf(filter).toString()
  const [typed, setTyped] = useState<{ over: string; filter: GameFilter } | null>(null)
  const draft = typed?.over === over ? typed.filter : filter
  const shown = sortGames(filterGames(games, filter), sort)

  // A search that was sent, or an order, is counted once it has stood for a second: whether a text was typed, how many picks are on and how many games are left, never the text. A list nobody has touched is not a search
  const pathname = usePathname()
  const withText = filter.query.trim() !== ""
  const filters = countFilters(filter)
  const asked = withText || filters > 0 || sort !== DEFAULT_SORT
  useSearchReport(asked ? { list: pathname === "/" ? "home" : "games", with_text: withText, filters, sort } : null, shown.length)

  function send(inPlace = false, search = draft) {
    const shelf = shelfOfSearch(search)
    if (shelf) return router.push(hrefIn(shelf))
    // Drawn before the page goes down to the results: they take the place of the rows
    flushSync(() => {
      setTyped(null)
      writeAddress(searchAsCategory(search, categories), sort, inPlace)
    })
    scrollToResults()
  }

  return (
    <GameSearchContext.Provider 
      value={{
        games,
        categories,
        filter,
        draft,
        sort,
        shown,
        setDraft: (next) => setTyped({ over, filter: next }),
        send,
        dismiss: () => setTyped((now) => (now === null ? null : { over, filter: { ...filter, query: now.over === over ? now.filter.query : filter.query } })),
        reset: () => {
          setTyped(null)
          writeAddress(NO_FILTER, sort, false)
        },
        setSort: (next) => writeAddress(filter, next, true),
      }}
    >{children}</GameSearchContext.Provider>
  )
}

/** The search of the home, for the components that draw it: they sit inside `GameSearch`. */
export function useGameSearch() {
  const value = useContext(GameSearchContext)
  if (value === null) throw new Error("useGameSearch() must be used inside <GameSearch>")
  return value
}
