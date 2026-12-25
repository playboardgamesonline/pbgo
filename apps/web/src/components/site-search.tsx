"use client"

import { useEffect, useId, useState, type KeyboardEvent, type MouseEvent } from "react"
import { useRouter } from "next/navigation"

import { suggestCredits } from "@pbgo/catalog/credits"
import { categoriesOf, countFilters, filterGames, MAX_QUERY_LENGTH, NO_FILTER, searchAsCategory, suggestGames, type GameFilter } from "@pbgo/catalog/filter"
import { Button } from "@pbgo/ui/platform/button"
import { FilterButton, FilterCount } from "@pbgo/ui/platform/filters"
import { SearchField, SearchSuggestion, SearchSuggestionColumns, SearchSuggestions, SearchSuggestionsAll } from "@pbgo/ui/platform/search-field"
import { SearchWindow } from "@pbgo/ui/platform/search-window"
import { GameFilters } from "@/components/game-filters"
import { searchedPage, searchParamsOf, shelfOfSearch } from "@/components/game-search"
import { nameSearch, SearchCredits } from "@/components/search-credits"
import { directionOf } from "@/lib/i18n/locales"
import { useHrefIn, useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { useSearchIndex, type SuggestedGame } from "@/lib/search-index"
import { closeSiteSearch, leaveSiteSearch, openSiteSearch, siteSearchLeft, useSiteSearchOpen } from "@/lib/site-search-state"

const NO_GAMES: readonly SuggestedGame[] = []

/** How many games the window shows before anything is typed: the first of the catalog, the ones most looked for. */
const FIRST_GAMES = 6

/**
 * The search of the hub, in a window over any of its pages: the navbar mounts it once, and its button, ⌘ K (Ctrl K) or the field of a phone opens it. It finds the games of the whole catalog by their name, the people credited on them and their publishers, and its filters
 * are behind the round button at the end of its field.
 */
export function SiteSearch() {
  const open = useSiteSearchOpen()
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
      event.preventDefault()
      // Not over another window (the settings, a confirmation); the cookie banner is a dialog too, and it stops nothing
      if (!document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"], [aria-modal="true"]')) openSiteSearch()
    }
    document.addEventListener("keydown", onKey)
    window.addEventListener("popstate", siteSearchLeft)
    return () => {
      document.removeEventListener("keydown", onKey)
      window.removeEventListener("popstate", siteSearchLeft)
    }
  }, [])
  return open ? <OpenSearch /> : null
}

/**
 * The window while it is open. It holds a search and changes nothing on the page: Enter, the button at its foot or the first row launches it, and its results are `/games` (the page the visitor is on, or the one they are taken to), or the page of a shelf when the text alone names one
 * (`shelfOfSearch`). On `/games` it opens on the search the page shows. While the visitor types it suggests the games the text finds, and beside them the designers and artists, then the publishers (`suggestCredits`): a press on a game, or Enter on the row the arrow keys are on, opens its
 * page, and a name launches the search of that name alone. Before anything is typed it shows the first games of the catalog.
 */
function OpenSearch() {
  const router = useRouter()
  const locale = useSiteLocale()
  const hrefIn = useHrefIn()
  const t = useHubTexts()
  const index = useSearchIndex(locale)
  const games = index ?? NO_GAMES
  const [filter, setFilter] = useState<GameFilter>(() => searchedPage()?.filter ?? NO_FILTER)
  const [filtering, setFiltering] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()
  const filtersId = useId()

  const typed = filter.query.trim() !== ""
  const picks = countFilters({ ...filter, query: "" })
  const matching = filterGames(games, filter)
  const found = typed ? suggestGames(games, filter.query) : matching.slice(0, FIRST_GAMES)
  const credits = typed ? suggestCredits(games, filter.query) : { people: [], publishers: [] }
  // The arrow keys go down the games, then the people, then the publishers
  const names = [...credits.people, ...credits.publishers]
  const count = found.length + names.length
  const optionId = (option: number) => `${listId}-${option}`
  const showLabel = t.filters.show(t.list.games(matching.length))

  function send(search = filter) {
    const inPlace = leaveSiteSearch()
    const asked = searchAsCategory(search, categoriesOf(games))
    const shelf = shelfOfSearch(search)
    const page = searchedPage()
    // The page is drawn again once the window has let go of it: it cannot scroll under an open window
    if (page && !shelf) return requestAnimationFrame(() => page.show(asked, inPlace))
    const params = searchParamsOf(asked).toString()
    router[inPlace ? "replace" : "push"](hrefIn(shelf ?? (params === "" ? "/games" : `/games?${params}`)))
  }

  function follow(option: number) {
    const game = found[option]
    if (!game) return send(nameSearch(names[option - found.length].name))
    router[leaveSiteSearch() ? "replace" : "push"](hrefIn(`/game/${game.slug}`))
  }

  function onKeyDown(event: KeyboardEvent) {
    if (filtering || count === 0) return
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const next = active + (event.key === "ArrowDown" ? 1 : -1)
      // From the field down to the first, up from the first back to the field
      const to = next < -1 ? count - 1 : next >= count ? -1 : next
      setActive(to)
      if (to >= 0) document.getElementById(optionId(to))?.scrollIntoView({ block: "nearest" })
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault()
      follow(active)
    }
  }

  const rows = found.map((game, option) => (
    <SearchSuggestion
      key={game.slug}
      id={optionId(option)}
      href={hrefIn(`/game/${game.slug}`)}
      data-game={game.live ? game.slug : undefined}
      picture={game.picture}
      pictureFit={game.pictureFills ? "cover" : "contain"}
      title={game.name}
      detail={game.detail}
      badge={game.badge}
      active={option === active}
      tabIndex={-1}
      onMouseDown={(event) => event.preventDefault()}
      onMouseMove={() => setActive(option)}
      onClick={(event: MouseEvent) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        follow(option)
      }}
    />
  ))

  return (
    <SearchWindow
      open
      onOpenChange={(next) => !next && closeSiteSearch()}
      label={t.search.label}
      dir={directionOf(locale)}
      field={
        <>
          <SearchField
            bare
            autoFocus
            aria-label={t.search.label}
            placeholder={t.search.placeholder}
            value={filter.query}
            onValueChange={(query) => {
              setFilter({ ...filter, query })
              setFiltering(false)
              setActive(-1)
            }}
            clearLabel={t.search.clear}
            maxLength={MAX_QUERY_LENGTH}
            onSearch={() => send()}
            onFocus={(event) => event.target.select()}
            onKeyDown={onKeyDown}
            className="h-full"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={!filtering && count > 0}
            aria-controls={!filtering && count > 0 ? listId : undefined}
            aria-activedescendant={!filtering && active >= 0 ? optionId(active) : undefined}
          />
          <FilterButton aria-label={t.filters.filters} aria-expanded={filtering} aria-controls={filtering ? filtersId : undefined} onClick={() => setFiltering(!filtering)}>
            <FilterCount count={picks} />
          </FilterButton>
        </>
      }
      foot={
        filtering && (
          <>
            <Button type="button" variant="ghost" size="lg" disabled={picks === 0} onClick={() => setFilter({ ...NO_FILTER, query: filter.query })}>
              {t.filters.clear}
            </Button>
            <Button type="button" size="lg" className="ms-auto tabular-nums" onClick={() => send()}>
              {showLabel}
            </Button>
          </>
        )
      }
    >
      {index === null ? null : filtering ? (
        <div id={filtersId} className="p-3">
          <GameFilters categories={categoriesOf(games)} filter={filter} onChange={setFilter} />
        </div>
      ) : count === 0 ? (
        <div className="flex flex-col items-center gap-1 px-6 py-16 text-center">
          <p className="text-base text-foreground">{t.list.noMatch}</p>
          <p className="text-sm text-muted-foreground">{t.list.noMatchHint}</p>
        </div>
      ) : (
        <SearchSuggestions id={listId} aria-label={t.search.suggested}>
          {(typed || picks > 0) && (
            <SearchSuggestionsAll onMouseDown={(event) => event.preventDefault()} onMouseMove={() => setActive(-1)} onClick={() => send()}>
              {showLabel}
            </SearchSuggestionsAll>
          )}
          {names.length === 0 ? (
            <div role="presentation" className="grid gap-0.5 md:grid-cols-2">
              {rows}
            </div>
          ) : (
            <SearchSuggestionColumns>
              <div role="presentation" className="flex flex-col gap-0.5">
                {rows}
              </div>
              <SearchCredits
                {...credits}
                option={(name) => ({ id: optionId(found.length + name), active: active === found.length + name, onMouseMove: () => setActive(found.length + name) })}
                onPick={(name) => send(nameSearch(name))}
              />
            </SearchSuggestionColumns>
          )}
        </SearchSuggestions>
      )}
    </SearchWindow>
  )
}
