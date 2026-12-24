"use client"

import { useId, useState, type KeyboardEvent } from "react"
import { useRouter } from "next/navigation"

import { MAX_QUERY_LENGTH, NO_FILTER, countFilters, filterGames, searchAsCategory, suggestGames, type GameFilter, type GameIndex } from "@pbgo/catalog/filter"
import { shelfOfQuery } from "@pbgo/catalog/shelves"
import { FilterBar, FilterButton, FilterCount, FilterSubmit } from "@pbgo/ui/platform/filter-bar"
import { SearchField, SearchSuggestion, SearchSuggestions } from "@pbgo/ui/platform/search-field"
import { useGameFilters } from "@/components/game-filters"
import { searchParamsOf } from "@/components/game-search"
import { ListFilterSegments, ListFilterSheet } from "@/components/list-filters"
import { useHrefIn, useHubTexts } from "@/lib/i18n/site-locale"

/** A game as the suggestions of the field draw it: what the search reads of it, its picture (its cover, which fills the frame, else its logo, contained), its players and duration ("2–8 players · 45 min") and its badge ("Coming soon", "New"). */
export type SuggestedGame = GameIndex & { picture?: string; pictureFills?: boolean; detail?: string; badge?: string }

/**
 * The search of the public home, a real search of the whole catalog in the capsule of `/games` (`FilterBar`): the field, the filters (`useGameFilters`) and the "Search" button. While the visitor types, the field
 * suggests the games its text finds (`suggestGames`, six at most, the names that start with it first): a press on one, or Enter on the one the arrow keys are on, opens its page. Escape, or leaving the field, closes the
 * list. Nothing under the bar moves while the visitor types or picks: the search is sent by the button, by Enter or by the button at the foot of a panel of several picks and of the sheet of a phone, and takes them to its results, `/games` with
 * the text and the picks in its address (`searchParamsOf`; a text alone that names a shelf of the home leads to its page, `/games/party` (`shelfOfQuery`), and a text that is the name of a category is sent as that
 * category, `searchAsCategory`; the text is scrubbed from the analytics, `scrub.ts`), where the same bar goes on filtering the list. A search with nothing typed or picked opens the whole list.
 * `games` are every game of the catalog in its order; `categories` the ones they have (`categoriesOf`).
 */
export function HomeSearch({ games, categories }: { games: readonly SuggestedGame[]; categories: readonly string[] }) {
  const router = useRouter()
  const [filter, setFilter] = useState<GameFilter>(NO_FILTER)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [sheet, setSheet] = useState(false)
  const listId = useId()
  const words = useHubTexts()
  const t = words.search
  const hrefIn = useHrefIn()
  const { filters, clearAll, showLabel } = useGameFilters({ categories, filter, pick: setFilter, found: filterGames(games, filter).length })

  const found = open ? suggestGames(games, filter.query) : []
  const shown = found.length > 0
  const activeGame = shown && active >= 0 ? found[active] : undefined
  const optionId = (slug: string) => `${listId}-${slug}`

  function send() {
    setOpen(false)
    // "party games" alone is the page of its shelf, "deduction" the Deduction category: words that name a kind of game, not words to find in the names
    const shelf = countFilters({ ...filter, query: "" }) === 0 ? shelfOfQuery(filter.query) : undefined
    if (shelf) return router.push(hrefIn(`/games/${shelf.slug}`))
    const params = searchParamsOf(searchAsCategory(filter, categories)).toString()
    router.push(hrefIn(params === "" ? "/games" : `/games?${params}`))
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!shown) return
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      // From the field down to the first, up from the first back to the field
      setActive((current) => {
        const next = current + step
        return next < -1 ? found.length - 1 : next >= found.length ? -1 : next
      })
    } else if (event.key === "Enter" && activeGame) {
      event.preventDefault()
      setOpen(false)
      router.push(hrefIn(`/game/${activeGame.slug}`))
    } else if (event.key === "Escape") {
      event.preventDefault()
      setOpen(false)
    }
  }

  return (
    <div className="relative text-start">
      <FilterBar>
        <SearchField
          bare
          aria-label={t.label}
          placeholder={t.placeholder}
          value={filter.query}
          onValueChange={(query) => {
            setFilter({ ...filter, query })
            setOpen(true)
            setActive(-1)
          }}
          clearLabel={t.clear}
          maxLength={MAX_QUERY_LENGTH}
          className="md:h-full md:pl-6"
          onSearch={send}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={shown}
          aria-controls={shown ? listId : undefined}
          aria-activedescendant={activeGame ? optionId(activeGame.slug) : undefined}
        />
        <ListFilterSegments filters={filters} onClearAll={clearAll} onShow={send} showLabel={showLabel} />
        <FilterButton aria-label={words.filters.filters} aria-haspopup="dialog" className="md:hidden" onClick={() => setSheet(true)}>
          <FilterCount count={filters.filter((one) => one.value !== undefined).length} />
        </FilterButton>
        <FilterSubmit className="max-md:hidden" onClick={send}>
          {t.submit}
        </FilterSubmit>
      </FilterBar>
      {shown && (
        <SearchSuggestions id={listId} aria-label={t.suggested} className="md:end-auto md:w-120">
          {found.map((game, index) => (
            <SearchSuggestion
              key={game.slug}
              id={optionId(game.slug)}
              href={hrefIn(`/game/${game.slug}`)}
              data-game={game.live ? game.slug : undefined}
              picture={game.picture}
              pictureFit={game.pictureFills ? "cover" : "contain"}
              title={game.name}
              detail={game.detail}
              badge={game.badge}
              active={index === active}
              // The field keeps the focus, so the list is still there when the press ends and the link is followed
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              tabIndex={-1}
            />
          ))}
        </SearchSuggestions>
      )}
      <ListFilterSheet open={sheet} onClose={() => setSheet(false)} onShow={send} filters={filters} onClearAll={clearAll} showLabel={showLabel} />
    </div>
  )
}
