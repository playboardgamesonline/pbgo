"use client"

import { useId, useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { MAX_QUERY_LENGTH, suggestGames, type GameIndex } from "@pbgo/catalog/filter"
import { Button } from "@pbgo/ui/platform/button"
import {
  SearchBar,
  SearchBarClear,
  SearchBarField,
  SearchBarFooter,
  SearchBarInput,
  SearchBarSubmit,
  SearchBarSuggestion,
  SearchBarSuggestions,
} from "@pbgo/ui/platform/search-bar"
import { useHrefIn, useHubTexts } from "@/lib/i18n/site-locale"

/** A game as the suggestions of the field draw it: what the search reads of it, its picture (its cover, which fills the frame, else its logo, contained), its players and duration ("2–8 players · 45 min") and its badge ("Coming soon", "New"). */
export type SuggestedGame = GameIndex & { picture?: string; pictureFills?: boolean; detail?: string; badge?: string }

/**
 * The search of the games, in a `box` search bar (`SearchBar` of `@pbgo/ui`): the field on the first line, then, on the second, the filters at the left (`filters`: the category first) and the
 * "Search" button at the right. The page owns the text, the picks and what sending does (`onSearch`). With `suggestions` (the home), the field suggests the games its text finds while the visitor
 * types (`suggestGames`, six at most, the names that start with it first), in a list under the bar: a press on one, or Enter on the one the arrow keys are on, opens that game's page; Enter
 * anywhere else, the magnifier or the button sends the search. Escape, or leaving the field, closes the list.
 */
export function GameSearchBox({
  label,
  placeholder,
  query,
  onQueryChange,
  filters,
  onSearch,
  suggestions,
}: {
  /** What a screen reader hears of the bar and of the field: "Search games". */
  label: string
  placeholder: string
  query: string
  onQueryChange: (query: string) => void
  filters: ReactNode
  onSearch: () => void
  /** The games the field may suggest, in the order to suggest them in when they are as close to the text: none, no list. */
  suggestions?: readonly SuggestedGame[]
}) {
  const router = useRouter()
  const t = useHubTexts()
  const hrefIn = useHrefIn()
  const field = useRef<HTMLInputElement>(null)
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const found = suggestions && open ? suggestGames(suggestions, query) : []
  const shown = found.length > 0
  const activeGame = shown && active >= 0 ? found[active] : undefined
  const optionId = (slug: string) => `${listId}-${slug}`

  function type(next: string) {
    onQueryChange(next)
    setOpen(true)
    setActive(-1)
  }

  return (
    <SearchBar
      layout="box"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault()
        setOpen(false)
        // On a phone the keyboard hides what the search finds
        if (window.matchMedia("(pointer: coarse)").matches) field.current?.blur()
        onSearch()
      }}
      after={
        shown && (
          <SearchBarSuggestions id={listId} aria-label={t.search.suggested}>
            {found.map((game, index) => (
              <SearchBarSuggestion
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
          </SearchBarSuggestions>
        )
      }
    >
      <SearchBarField>
        <SearchBarSubmit aria-label={t.search.submit} />
        <SearchBarInput
          ref={field}
          value={query}
          onChange={(event) => type(event.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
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
          }}
          aria-label={label}
          placeholder={placeholder}
          maxLength={MAX_QUERY_LENGTH}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          {...(suggestions && {
            role: "combobox",
            "aria-autocomplete": "list" as const,
            "aria-expanded": shown,
            "aria-controls": shown ? listId : undefined,
            "aria-activedescendant": activeGame ? optionId(activeGame.slug) : undefined,
          })}
        />
        {query !== "" && (
          <SearchBarClear
            aria-label={t.search.clear}
            onClick={() => {
              type("")
              field.current?.focus()
            }}
          />
        )}
      </SearchBarField>
      <SearchBarFooter
        end={
          <Button type="submit" size="lg" className="shrink-0 px-5 text-base">
            {t.search.submit}
          </Button>
        }
      >
        {filters}
      </SearchBarFooter>
    </SearchBar>
  )
}
