"use client"

import { useEffect, useId, useState, type KeyboardEvent, type MouseEvent } from "react"
import { useRouter } from "next/navigation"
import { BalloonIcon, ChessKnightIcon, HandshakeIcon, MaskIcon, PartyPopperIcon, Search01Icon, SpadesIcon, Sword01Icon, Timer01Icon, UserIcon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { AnimatePresence } from "motion/react"

import { bggPictureUrl, type BggGame, type SearchFind } from "@pbgo/core/lib/game-wishes"
import { suggestCredits } from "@pbgo/catalog/credits"
import { categoriesOf, countFilters, filterGames, MAX_QUERY_LENGTH, NO_FILTER, normalize, searchAsCategory, suggestGames, type GameFilter } from "@pbgo/catalog/filter"
import { shelvesWithPages, type ShelfId } from "@pbgo/catalog/shelves"
import { Button } from "@pbgo/ui/platform/button"
import { FilterButton, FilterCount } from "@pbgo/ui/platform/filters"
import { Kbd } from "@pbgo/ui/platform/kbd"
import { SearchCoverSuggestion, SearchField, SearchKindSuggestion, SearchSuggestion, SearchSuggestionColumns, SearchSuggestionGroup, SearchSuggestions, SearchSuggestionsAll, SearchWishSuggestion } from "@pbgo/ui/platform/search-field"
import { SearchWindow, SearchWindowFoot, SearchWindowKeys } from "@pbgo/ui/platform/search-window"
import { PoweredByBgg } from "@pbgo/ui/brands"
import { Skeleton } from "@pbgo/ui/platform/skeleton"
import { GameFilters } from "@/components/game-filters"
import { searchedPage, searchParamsOf, shelfOfSearch } from "@/components/game-search"
import { nameSearch, SearchCredits } from "@/components/search-credits"
import { useBggGames } from "@/lib/bgg-search"
import { durationLabel, playersLabel } from "@/lib/game-card-props"
import { useGameWishes } from "@/lib/game-wishes"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { directionOf } from "@/lib/i18n/locales"
import { useHrefIn, useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { useSearchIndex, type SuggestedGame } from "@/lib/search-index"
import { useSearchCount } from "@/lib/search-count"
import { closeSiteSearch, leaveSiteSearch, openSiteSearch, siteSearchLeft, useSiteSearchOpen } from "@/lib/site-search-state"

const NO_GAMES: readonly SuggestedGame[] = []

/** How many games the window shows before anything is typed: the first of the catalog, the ones most looked for. */
const FIRST_GAMES = 6

/** From how many letters a text suggests names beside the games: a single one starts too many. */
const NAMES_FROM = 2

const SHELF_ICONS = { party: PartyPopperIcon, coop: HandshakeIcon, bluff: MaskIcon, expert: ChessKnightIcon, duo: UserMultipleIcon, quick: Timer01Icon, deduction: Search01Icon, kids: BalloonIcon, takethat: Sword01Icon, tricks: SpadesIcon, solo: UserIcon } satisfies Record<ShelfId, unknown>

/**
 * The search of the hub, in a window over any of its pages: the navbar mounts it once, and its button, ⌘K (Ctrl K) or the field of a phone opens it. It finds the games of the whole catalog by their name, the people credited on them and their publishers, and its filters
 * are behind the round button at the end of its field.
 */
export function SiteSearch() {
  const open = useSiteSearchOpen()
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      // A browser that fills a field in by itself sends a `keydown` with no key
      if (event.key?.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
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
  return <AnimatePresence>{open && <OpenSearch key="search" />}</AnimatePresence>
}

/**
 * The window while it is open. It holds a search and changes nothing on the page until the visitor sends it: its results are `/games` (the page the visitor is on, or the one they are taken to), or the page of a shelf when the text alone names one
 * (`shelfOfSearch`). On `/games` it opens on the search the page shows. Before anything is typed it shows the first games of the catalog as covers, and the kinds of games that have a page. While the visitor types it suggests the games the text finds, and beside them
 * the designers and artists, then the publishers (`suggestCredits`). Under all of it, always, come the games of BoardGameGeek that the platform does not have (`useBggGames`), whose press says the visitor would like to play one here and goes nowhere. Enter follows the active row: the first game as soon as the text starts its name, or the one the arrow keys or the pointer are on; with none, it sends the search, as the button beside the heading of the games does.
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
  // The row the visitor is on, once they moved: until then the text decides
  const [moved, setMoved] = useState<number | null>(null)
  const listId = useId()
  const filtersId = useId()

  const text = filter.query.trim()
  const typed = text !== ""
  const picks = countFilters({ ...filter, query: "" })
  const browsing = !typed && picks === 0
  const matching = filterGames(games, filter)
  const found = typed ? suggestGames(games, filter.query) : matching.slice(0, FIRST_GAMES)
  const shelves = browsing ? shelvesWithPages(games) : []
  const credits = [...text].length >= NAMES_FROM ? suggestCredits(games, filter.query) : { people: [], publishers: [] }
  // The arrow keys go down the games, then the kinds of games, or the people, then the publishers
  const names = [...credits.people, ...credits.publishers]
  const before = found.length + shelves.length + names.length
  // The games of BoardGameGeek that the platform does not have: always after everything of the platform
  const { games: elsewhere, asking } = useBggGames(text)
  const { wanted, press } = useGameWishes(elsewhere.length > 0)
  const mine = [...found, ...(typed ? filterGames(games, { ...NO_FILTER, query: filter.query }) : [])]
  const finds: SearchFind | null = mine.some(({ live }) => live) ? "live" : mine.length > 0 ? "soon" : asking || index === null ? null : elsewhere.length > 0 ? "elsewhere" : "nothing"
  const meant = useSearchCount(text, finds)
  const count = before + elsewhere.length
  const startsName = [...text].length >= NAMES_FROM && found.length > 0 && !shelfOfSearch(filter) && normalize(found[0].name).startsWith(normalize(text))
  const active = moved ?? (startsName ? 0 : -1)
  const optionId = (option: number) => `${listId}-${option}`
  const showLabel = t.filters.show(t.list.games(matching.length))

  function send(search = filter) {
    meant()
    const inPlace = leaveSiteSearch()
    const asked = searchAsCategory(search, categoriesOf(games))
    const shelf = shelfOfSearch(search)
    const page = searchedPage()
    // The page is drawn again once the window has let go of it: it cannot scroll under an open window
    if (page && !shelf) return requestAnimationFrame(() => page.show(asked, inPlace))
    const params = searchParamsOf(asked).toString()
    router[inPlace ? "replace" : "push"](hrefIn(shelf ?? (params === "" ? "/games" : `/games?${params}`)))
  }

  const goTo = (path: string) => router[leaveSiteSearch() ? "replace" : "push"](hrefIn(path))

  function follow(option: number) {
    meant()
    const shelf = shelves[option - found.length]
    if (option < found.length) goTo(`/game/${found[option].slug}`)
    else if (option >= before) void press(elsewhere[option - before].id)
    else if (shelf) goTo(`/games/${shelf.slug}`)
    else send(nameSearch(names[option - found.length].name))
  }

  function onKeyDown(event: KeyboardEvent) {
    if (filtering || count === 0) return
    const down = event.key === "ArrowDown"
    const sideways = browsing && (event.key === "ArrowRight" || event.key === "ArrowLeft")
    if (down || event.key === "ArrowUp" || sideways) {
      event.preventDefault()
      // The covers and the kinds are grids: sideways goes to the next one, up and down to the row under or over, as they are drawn
      const forward = down || (sideways && (event.key === "ArrowRight") === (directionOf(locale) === "ltr"))
      const to = browsing && !sideways ? rowFrom(active, down) : active + (forward ? 1 : -1)
      const next = to < -1 ? count - 1 : to >= count ? -1 : to
      setMoved(next)
      if (next >= 0) document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" })
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault()
      follow(active)
    }
  }

  /** The option of the row under (or over) the one of `option` that is the closest to it across, -1 for the field. */
  function rowFrom(option: number, down: boolean): number {
    const boxes = Array.from({ length: count }, (_, each) => document.getElementById(optionId(each))!.getBoundingClientRect())
    if (option < 0) return down ? 0 : count - 1
    const here = boxes[option]
    const beyond = boxes.map((box, each) => ({ box, each })).filter(({ box }) => (down ? box.top >= here.bottom - 1 : box.bottom <= here.top + 1))
    if (beyond.length === 0) return -1
    const row = down ? Math.min(...beyond.map(({ box }) => box.top)) : Math.max(...beyond.map(({ box }) => box.top))
    const across = ({ box }: { box: DOMRect }) => Math.abs(box.left + box.width / 2 - here.left - here.width / 2)
    return beyond.filter(({ box }) => Math.abs(box.top - row) < 1).sort((a, b) => across(a) - across(b))[0].each
  }

  /** What every row has as an option of the field's list. The field keeps the focus, for the arrow keys to go on. */
  const optionProps = (option: number) => ({
    id: optionId(option),
    active: option === active,
    tabIndex: -1,
    onMouseDown: (event: MouseEvent) => event.preventDefault(),
    onMouseMove: () => option !== active && setMoved(option),
    onClick: (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      follow(option)
    },
  })
  const gameProps = (game: SuggestedGame) =>
    ({ href: hrefIn(`/game/${game.slug}`), "data-game": game.live ? game.slug : undefined, picture: game.picture, pictureFit: game.pictureFills ? "cover" : "contain", title: game.name }) as const

  /** "1–4 players · 60 min · 2020", as the platform's own rows say it, with the year, which tells two games of one name apart. */
  const bggDetail = (game: BggGame) => [playersLabel(game.players, locale), durationLabel(game.duration, locale), game.year].filter(Boolean).join(" · ") || undefined
  const rows = found.map((game, option) => <SearchSuggestion key={game.slug} {...gameProps(game)} {...optionProps(option)} typed={filter.query} detail={game.detail} badge={game.badge} />)
  const all = (
    <SearchSuggestionsAll onMouseDown={(event) => event.preventDefault()} onClick={() => send()}>
      {showLabel}
    </SearchSuggestionsAll>
  )

  const bgg = elsewhere.length > 0 && (
    <SearchSuggestionGroup
      heading={t.search.elsewhere}
      end={<PoweredByBgg className="me-2 h-5" />}
      className={before > 0 ? "mt-2 border-t pt-2" : undefined}
    >
      {elsewhere.map((game, each) => {
        const { onClick: _, ...rest } = optionProps(before + each)
        return <SearchWishSuggestion key={game.id} {...rest} onClick={() => follow(before + each)} picture={game.picture ? bggPictureUrl(game.id) : undefined} title={game.name} typed={filter.query} detail={bggDetail(game)} wanted={wanted.includes(game.id)} askLabel={t.search.want} doneLabel={t.search.wanted} />
      })}
    </SearchSuggestionGroup>
  )

  return (
    <SearchWindow
      onClose={closeSiteSearch}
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
              setMoved(null)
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
        filtering ? (
          <SearchWindowFoot>
            <Button type="button" variant="ghost" size="lg" disabled={picks === 0} onClick={() => setFilter({ ...NO_FILTER, query: filter.query })}>
              {t.filters.clear}
            </Button>
            <Button type="button" size="lg" className="ms-auto tabular-nums" onClick={() => send()}>
              {showLabel}
            </Button>
          </SearchWindowFoot>
        ) : (
          count > 0 && (
            <SearchWindowKeys>
              <span>
                <Kbd>{browsing ? "← ↑ ↓ →" : "↑ ↓"}</Kbd>
                {t.search.move}
              </span>
              <span className={matching.length === 0 && active < 0 ? "hidden!" : "tabular-nums"}>
                <Kbd>↵</Kbd>
                {active >= before ? (wanted.includes(elsewhere[active - before].id) ? t.search.unwant : t.search.want) : active >= 0 ? t.search.open : showLabel}
              </span>
            </SearchWindowKeys>
          )
        )
      }
    >
      {index === null ? (
        <div aria-hidden="true" className="grid grid-cols-3 gap-4 p-2 pt-12 md:grid-cols-6">
          {Array.from({ length: FIRST_GAMES }, (_, each) => (
            <Skeleton key={each} className="aspect-4/3 rounded-tile" />
          ))}
        </div>
      ) : filtering ? (
        <div id={filtersId} className="p-3">
          <GameFilters categories={categoriesOf(games)} filter={filter} onChange={setFilter} />
        </div>
      ) : count === 0 && asking ? (
        <div aria-hidden="true" className="flex flex-col gap-3 p-2">
          {Array.from({ length: 3 }, (_, each) => (
            <Skeleton key={each} className="h-14 rounded-tile" />
          ))}
        </div>
      ) : count === 0 ? (
        <div className="flex flex-col items-center gap-1 px-6 py-16 text-center">
          <p className="text-base text-foreground">{t.list.noMatch}</p>
          <p className="text-sm text-muted-foreground">{t.list.noMatchHint}</p>
        </div>
      ) : browsing ? (
        <SearchSuggestions id={listId} aria-label={t.search.suggested} className="gap-2">
          <SearchSuggestionGroup heading={t.sort.trending}>
            <div role="presentation" className="grid grid-cols-3 md:grid-cols-6">
              {found.map((game, option) => (
                <SearchCoverSuggestion key={game.slug} {...gameProps(game)} {...optionProps(option)} />
              ))}
            </div>
          </SearchSuggestionGroup>
          {shelves.length > 0 && (
            <SearchSuggestionGroup heading={t.filters.categories}>
              <div role="presentation" className="grid md:grid-cols-3">
                {shelves.map(({ id, slug }, shelf) => (
                  <SearchKindSuggestion key={id} href={hrefIn(`/games/${slug}`)} icon={SHELF_ICONS[id]} title={t.shelves[id].heading} {...optionProps(found.length + shelf)} />
                ))}
              </div>
            </SearchSuggestionGroup>
          )}
        </SearchSuggestions>
      ) : (
        <SearchSuggestions id={listId} aria-label={t.search.suggested}>
          {before > 0 && (
            <SearchSuggestionColumns single={names.length === 0}>
              <SearchSuggestionGroup heading={CHROME_TEXTS[locale].tabs.games} end={all}>
                {rows}
              </SearchSuggestionGroup>
              {names.length > 0 && <SearchCredits {...credits} option={(name) => optionProps(found.length + name)} />}
            </SearchSuggestionColumns>
          )}
          {bgg}
        </SearchSuggestions>
      )}
    </SearchWindow>
  )
}
