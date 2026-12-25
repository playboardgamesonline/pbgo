"use client"

import { useId, useState, type KeyboardEvent } from "react"
import { useRouter } from "next/navigation"

import { suggestCredits, type GameCredits } from "@pbgo/catalog/credits"
import { filterGames, suggestGames, type GameFilter, type GameIndex } from "@pbgo/catalog/filter"
import { SearchSuggestion, SearchSuggestionColumns, SearchSuggestions, SearchSuggestionsAll } from "@pbgo/ui/platform/search-field"
import { useGameFilters } from "@/components/game-filters"
import { nameSearch, SearchCredits } from "@/components/search-credits"
import { PageSearch } from "@/components/page-search"
import { useHrefIn, useHubTexts } from "@/lib/i18n/site-locale"

/** A game as the suggestions of the field draw it: what the search reads of it, its credits (the people and the publishers suggested beside it), its picture (its cover, which fills the frame, else its logo, contained), its players and duration ("2–8 players · 45 min") and its badge ("Coming soon", "New"). */
export type SuggestedGame = GameIndex & { credits: GameCredits; picture?: string; pictureFills?: boolean; detail?: string; badge?: string }

/**
 * The search of the games, the same on the public home (`HomeSearch`) and on `/games` (`HeroSearch`): the capsule (`PageSearch`) with the filters of the games (`useGameFilters`). It holds a search and changes nothing
 * on the page while the visitor types or picks: Enter, the button at the foot of a panel or the first row of the suggestions sends it (`onSend`). While the visitor types, the field suggests the games its text finds (`suggestGames`,
 * six at most, the names that start with it first): a press on one, or Enter on the one the arrow keys are on, opens its page. Beside them, at the right, are the designers and artists, then the publishers (`suggestCredits`): a press on one
 * launches the search of that name alone, whatever is picked in the bar. Escape, or leaving the field, closes the list.
 */
export function GameSearchBar({ games, categories, filter, onChange, onSend, onDismiss, textSent, onOpenFilters }: { games: readonly SuggestedGame[]; categories: readonly string[]; filter: GameFilter; onChange: (next: GameFilter) => void; onSend: (search?: GameFilter) => void; onDismiss: () => void; textSent?: boolean; onOpenFilters: () => void }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()
  const t = useHubTexts().search
  const hrefIn = useHrefIn()
  const { filters, clearAll, showLabel } = useGameFilters({ categories, filter, pick: onChange, found: filterGames(games, filter).length })

  const found = open ? suggestGames(games, filter.query) : []
  const shown = found.length > 0
  const credits = shown ? suggestCredits(games, filter.query) : { people: [], publishers: [] }
  // The arrow keys go down the games, then the people, then the publishers
  const names = [...credits.people, ...credits.publishers]
  const count = found.length + names.length
  const optionId = (index: number) => `${listId}-${index}`

  function send(search?: GameFilter) {
    setOpen(false)
    onSend(search)
  }

  function follow(index: number) {
    const game = found[index]
    if (!game) return send(nameSearch(names[index - found.length].name))
    setOpen(false)
    router.push(hrefIn(`/game/${game.slug}`))
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!shown) return
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      // From the field down to the first, up from the first back to the field
      setActive((current) => {
        const next = current + step
        return next < -1 ? count - 1 : next >= count ? -1 : next
      })
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault()
      follow(active)
    } else if (event.key === "Escape") {
      event.preventDefault()
      setOpen(false)
    }
  }

  return (
    <div className="relative mx-auto max-w-280 text-start">
      <PageSearch
        label={t.label}
        placeholder={t.placeholder}
        query={filter.query}
        onQueryChange={(query) => {
          onChange({ ...filter, query })
          setOpen(true)
          setActive(-1)
        }}
        onSearch={() => send()}
        filters={filters}
        onClearAll={clearAll}
        onDismiss={onDismiss}
        textSent={textSent}
        showLabel={showLabel}
        onOpenFilters={onOpenFilters}
        field={{
          onFocus: () => setOpen(true),
          onBlur: () => setOpen(false),
          onKeyDown,
          role: "combobox",
          "aria-autocomplete": "list",
          "aria-expanded": shown,
          "aria-controls": shown ? listId : undefined,
          "aria-activedescendant": shown && active >= 0 ? optionId(active) : undefined,
        }}
      />
      {shown && (
        <SearchSuggestions id={listId} aria-label={t.suggested} className={names.length > 0 ? undefined : "md:end-auto md:w-120"}>
          <SearchSuggestionColumns>
            <div role="presentation" className="flex flex-col gap-0.5">
              <SearchSuggestionsAll onMouseDown={(event) => event.preventDefault()} onMouseEnter={() => setActive(-1)} onClick={() => send()}>
                {showLabel}
              </SearchSuggestionsAll>
              {found.map((game, index) => (
                <SearchSuggestion
                  key={game.slug}
                  id={optionId(index)}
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
            </div>
            {names.length > 0 && (
              <SearchCredits
                {...credits}
                option={(index) => ({ id: optionId(found.length + index), active: active === found.length + index, onMouseEnter: () => setActive(found.length + index) })}
                onPick={(name) => send(nameSearch(name))}
              />
            )}
          </SearchSuggestionColumns>
        </SearchSuggestions>
      )}
    </div>
  )
}
