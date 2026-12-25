"use client"

import { createContext, useContext, useSyncExternalStore } from "react"
import { LANGUAGE_COOKIE } from "@pbgo/accounts/language"
import { UiWordsProvider } from "@pbgo/ui/platform/ui-words"
import { AUTH_TEXTS, LIST_TEXTS, type AuthTexts, type ListTexts } from "./auth"
import { CHROME_TEXTS, type ChromeTexts } from "./chrome"
import { GAME_PAGE_TEXTS, type GamePageTexts } from "./game-page"
import { HOME_TEXTS, type HomeTexts } from "./home"
import { HUB_TEXTS, type HubTexts } from "./hub"
import { hrefIn, isSiteLocale, type SiteLocale } from "./locales"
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

/** The device's language, from its cookie (`LANGUAGE_COOKIE`), as a language of the hub's pages: English when it has none or one they are not written in. */
export function cookieLocale(): SiteLocale {
  const stored = document.cookie.split("; ").find((part) => part.startsWith(`${LANGUAGE_COOKIE}=`))?.slice(LANGUAGE_COOKIE.length + 1)
  return stored && isSiteLocale(stored) ? stored : "en"
}

const subscribeNever = () => () => {}

/**
 * The language of the member's own pages for what is drawn above them (the navbar): the one they picked, which the device's cookie keeps (`memberLocale` reads the same on the server). The server
 * draws the bar in English, since it is mounted once for every page and reads no cookie, and the browser puts it in the member's language as soon as it runs.
 */
export const useCookieLocale = (): SiteLocale => useSyncExternalStore(subscribeNever, cookieLocale, () => "en")

/** The words of a member's home in the page's language (`HOME_TEXTS`). */
export const useHomeTexts = (): HomeTexts => HOME_TEXTS[useSiteLocale()]
