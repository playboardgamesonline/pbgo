"use client"

import type { MouseEvent } from "react"

import type { SuggestedCredit } from "@pbgo/catalog/credits"
import { NO_FILTER, type GameFilter } from "@pbgo/catalog/filter"
import { SearchNameSuggestion, SearchSuggestionGroup } from "@pbgo/ui/platform/search-field"
import { searchParamsOf } from "@/components/game-search"
import { creditLabel } from "@/lib/i18n/credit-roles"
import { useHrefIn, useHubTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/** The search that a suggested name launches: every game that person or publisher is credited on. */
export const nameSearch = (name: string): GameFilter => ({ ...NO_FILTER, query: name })

const ROLE_LABELS = { designer: "Designer", artist: "Artist" } as const

/** What a row is as an option of a field's list: its id, whether the arrow keys are on it, and what the pointer does. */
type Option = { id: string; active: boolean; onMouseEnter: () => void }

/**
 * The names suggested beside the games (`suggestCredits`): the designers and artists, each with what they do, then the publishers, each with how many games they are on. A press launches the search of that name (`onPick`); the row is
 * a link to its results too, for a new tab. `option` makes them options of the field's list, by their place among all the names; without it they are links of a page (the search screen of a phone).
 */
export function SearchCredits({ people, publishers, option, onPick }: { people: readonly SuggestedCredit[]; publishers: readonly SuggestedCredit[]; option?: (index: number) => Option; onPick: (name: string) => void }) {
  const t = useHubTexts()
  const locale = useSiteLocale()
  const hrefIn = useHrefIn()

  const row = (kind: "person" | "brand", { name, roles, mark, games }: SuggestedCredit, index: number) => (
    <SearchNameSuggestion
      key={name}
      kind={kind}
      name={name}
      mark={mark}
      detail={[roles.map((role) => creditLabel(ROLE_LABELS[role], locale)).join(", "), t.list.games(games)].filter(Boolean).join(" · ")}
      href={hrefIn(`/games?${searchParamsOf(nameSearch(name))}`)}
      onClick={(event: MouseEvent) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        onPick(name)
      }}
      {...(option
        ? // The field keeps the focus, so the list is still there when the press ends
          { ...option(index), tabIndex: -1, onMouseDown: (event: MouseEvent) => event.preventDefault() }
        : { option: false })}
    />
  )
  return (
    <div role="presentation" className="flex flex-col gap-2">
      {people.length > 0 && <SearchSuggestionGroup heading={t.search.people}>{people.map((person, index) => row("person", person, index))}</SearchSuggestionGroup>}
      {publishers.length > 0 && <SearchSuggestionGroup heading={t.search.publishers}>{publishers.map((publisher, index) => row("brand", publisher, people.length + index))}</SearchSuggestionGroup>}
    </div>
  )
}
