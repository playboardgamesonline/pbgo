"use client"

import { useEffect, useState } from "react"

import type { GameCredits } from "@pbgo/catalog/credits"
import type { GameIndex } from "@pbgo/catalog/filter"
import type { SiteLocale } from "@/lib/i18n/locales"

/** A game as the search suggests it: what the search reads of it, its credits (the people and the publishers suggested beside it), its picture (its cover, which fills the frame, else its logo, contained), its players and duration ("2–8 players · 45 min") and its badge ("Coming soon", "New"). */
export type SuggestedGame = GameIndex & { credits: GameCredits; picture?: string; pictureFills?: boolean; detail?: string; badge?: string }

const asked = new Map<SiteLocale, Promise<readonly SuggestedGame[]>>()
/** The answers that came: the window that opens again draws them from its first frame, at its full height. */
const answered = new Map<SiteLocale, readonly SuggestedGame[]>()

/** Asks for the games of the search in a language, once a visit (`/api/hub/search/<lang>`): when the visitor points at the search, so that they are there when its window opens. An answer that fails is asked for again the next time. */
export function loadSearchIndex(locale: SiteLocale): Promise<readonly SuggestedGame[]> {
  const known = asked.get(locale)
  if (known) return known
  const answer = fetch(`/api/hub/search/${locale}`).then(async (response) => {
    if (!response.ok) throw new Error(`The games of the search answered ${response.status}`)
    return ((await response.json()) as { games: SuggestedGame[] }).games
  })
  asked.set(locale, answer)
  answer.then(
    (games) => answered.set(locale, games),
    () => asked.delete(locale)
  )
  return answer
}

/** The games of the search, from the moment the window of the search is drawn: null until they are there. */
export function useSearchIndex(locale: SiteLocale): readonly SuggestedGame[] | null {
  const [index, setIndex] = useState<{ locale: SiteLocale; games: readonly SuggestedGame[] } | null>(() => {
    const games = answered.get(locale)
    return games ? { locale, games } : null
  })
  useEffect(() => {
    let live = true
    loadSearchIndex(locale).then(
      (games) => live && setIndex({ locale, games }),
      () => {}
    )
    return () => {
      live = false
    }
  }, [locale])
  return index?.locale === locale ? index.games : null
}
