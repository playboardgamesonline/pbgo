"use client"

import { createContext, useContext } from "react"
import { UiWordsProvider } from "@pbgo/ui/platform/ui-words"
import { AUTH_TEXTS, LIST_TEXTS, type AuthTexts, type ListTexts } from "./auth"
import { CHROME_TEXTS, type ChromeTexts } from "./chrome"
import { GAME_PAGE_TEXTS, type GamePageTexts } from "./game-page"
import { HUB_TEXTS, type HubTexts } from "./hub"
import { hrefIn, type SiteLocale } from "./locales"
import { uiWordsOf } from "./ui-words"

// The language of the page, for the components that run in the browser: the pages in another language (`app/(hub)/intl/[lang]`) give it to everything under them, any other page is English. A server
// component is given the language by its page instead. The navbar, mounted above every page, reads it from the address (`localeOfPath`).

const SiteLocaleContext = createContext<SiteLocale>("en")

export function SiteLocaleProvider({ locale, children }: { locale: SiteLocale; children: React.ReactNode }) {
  return (
    <SiteLocaleContext.Provider value={locale}>
      <UiWordsProvider words={uiWordsOf(locale)}>{children}</UiWordsProvider>
    </SiteLocaleContext.Provider>
  )
}

/** The language of the page. */
export const useSiteLocale = (): SiteLocale => useContext(SiteLocaleContext)

/** The words of the hub's pages of games in the page's language (`HUB_TEXTS`). */
export const useHubTexts = (): HubTexts => HUB_TEXTS[useSiteLocale()]

/** Where a link of the page leads in its language (`hrefIn`): `/games` is `/fr/games` on a French page, `/tables`, which has no French page yet, stays `/tables`. */
export function useHrefIn(): (href: string) => string {
  const locale = useSiteLocale()
  return (href) => hrefIn(href, locale)
}

/** The words of a game's page in the page's language (`GAME_PAGE_TEXTS`). */
export const useGamePageTexts = (): GamePageTexts => GAME_PAGE_TEXTS[useSiteLocale()]

/** The words of the sign-in and the sign-up in the page's language (`AUTH_TEXTS`). */
export const useAuthTexts = (): AuthTexts => AUTH_TEXTS[useSiteLocale()]

/** The words of the Tables and Tournaments tabs in the page's language (`LIST_TEXTS`). */
export const useListTexts = (): ListTexts => LIST_TEXTS[useSiteLocale()]

/** The words of the frame (the navbar's tabs, the footer) in the page's language (`CHROME_TEXTS`). */
export const useChromeTexts = (): ChromeTexts => CHROME_TEXTS[useSiteLocale()]
