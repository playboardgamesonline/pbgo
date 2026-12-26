import "server-only"
import type { ReactNode } from "react"
import { cookies, headers } from "next/headers"
import { LANGUAGE_COOKIE, matchPlatformLanguage } from "@pbgo/accounts/language"
import { directionOf, isSiteLocale, type SiteLocale } from "./locales"
import { SiteLocaleProvider } from "./site-locale"

// The pages of a signed-in member (their home, their profile and career, the settings, a player's profile) are private and never indexed, so they keep one address and are written in the language
// the member picked in their settings (the owner's call, 2026-12-16), not in a language of the address like the public pages (`/fr/games`). That choice is the account's, copied to the device's
// cookie (`LANGUAGE_COOKIE`, kept in step by `LanguageSync`), which the server reads here: English (UK) reads the English pages, as on the public ones.

/** The language of a member's page: the one of the device's cookie, else the browser's (a new device has no cookie yet, and `LanguageSync` counts on a page drawn in the browser's language then), English when it is one the hub's pages are not written in. */
export async function memberLocale(): Promise<SiteLocale> {
  const language = (await cookies()).get(LANGUAGE_COOKIE)?.value ?? matchPlatformLanguage((await headers()).get("accept-language"))
  return isSiteLocale(language) ? language : "en"
}

/** A member's page in their language: the components under it read it (`useSiteLocale`), and the page says it (`lang`, `dir`). */
export async function MemberLocale({ children }: { children: ReactNode }) {
  const locale = await memberLocale()
  return (
    <SiteLocaleProvider locale={locale}>
      <div lang={locale} dir={directionOf(locale)} className="contents">
        {children}
      </div>
    </SiteLocaleProvider>
  )
}
