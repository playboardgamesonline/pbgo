import "server-only"
import { isPlatformLanguage, matchPlatformLanguage, type PlatformLanguage } from "@pbgo/accounts/language"
import { cookies, headers } from "next/headers"
import { cache } from "react"
import { DEFAULT_LOCALE, fromAcceptLanguage, LOCALE_COOKIE, localeFor, type Locale } from "./i18n"

/**
 * Language of the visitor: remembered choice (cookie: any of the platform's thirteen languages, English if the games do not have it), else the browser's language
 * (Accept-Language: one the games lack gives English), else English (no header: a crawler). Same URL for everyone: the page is rendered in the language of the request. The
 * cookie follows the visitor's account when they have one (`@pbgo/accounts`), the server never reads the account itself.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  try {
    const stored = (await cookies()).get(LOCALE_COOKIE)?.value
    if (isPlatformLanguage(stored)) return localeFor(stored)
    return fromAcceptLanguage((await headers()).get("accept-language"))
  } catch {
    return DEFAULT_LOCALE
  }
})

/**
 * The visitor's language among the platform's thirteen (the remembered choice, else the browser's, else English), which a game's screen writes the platform's own words in
 * where the games lack it (`inPlatformLanguage`); `getLocale` is the one of the four that the game itself is read in.
 */
export const getPlatformLanguage = cache(async (): Promise<PlatformLanguage> => {
  try {
    const stored = (await cookies()).get(LOCALE_COOKIE)?.value
    if (isPlatformLanguage(stored)) return stored
    return matchPlatformLanguage((await headers()).get("accept-language"))
  } catch {
    return "en"
  }
})
