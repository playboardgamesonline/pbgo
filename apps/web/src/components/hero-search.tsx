"use client"

import { useMemo } from "react"
import { useGameSearch, type SearchedGame } from "@/components/game-search"
import { GameSearchBar, type SuggestedGame } from "@/components/game-search-bar"
import { openPhoneFilters } from "@/components/phone-search"

/** A game of the list as the field suggests it, from its card. */
const suggested = ({ props, ...game }: SearchedGame): SuggestedGame => ({
  ...game,
  picture: props.picture ?? props.logo,
  pictureFills: props.picture !== undefined,
  detail: [props.players, props.duration].filter(Boolean).join(" · ") || undefined,
})

/** The search of `/games`: the bar of the home (`GameSearchBar`), over the list. It holds the search of the page (`GameSearch`) until the visitor sends it, and the list then becomes its results. */
export function HeroSearch() {
  const { games, categories, draft, setDraft, dismiss, filter, send } = useGameSearch()
  const suggestions = useMemo(() => games.map(suggested), [games])
  return <GameSearchBar games={suggestions} categories={categories} filter={draft} onChange={setDraft} onSend={(search) => send(false, search)} onDismiss={dismiss} textSent={filter.query !== ""} onOpenFilters={openPhoneFilters} />
}
