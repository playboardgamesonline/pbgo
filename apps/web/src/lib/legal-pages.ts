/**
 * The legal pages the footer lists, in order: the privacy policy (which holds the cookies, `/privacy#cookies`) and the terms, each at an address of its own. The footer, the sign-in's foot and
 * `LegalView` read this list, so a new page is added here once. The legal notice, `/legal`, is not in it: nothing links to it for now (see the page).
 */
export const LEGAL_PAGES = [
  { id: "privacy", href: "/privacy" },
  { id: "terms", href: "/terms" },
] as const

/** A legal page that has a text of its own in `lib/legal/`: the two of the footer. */
export type LegalDocId = (typeof LEGAL_PAGES)[number]["id"]

/** Where the cookie banner and the settings send a visitor who wants to know what is kept on their device: the section of the privacy policy that lists it. */
export const COOKIES_HREF = "/privacy#cookies"

/**
 * The languages the legal pages are written in, English first (at `/privacy`), each other one under its prefix (`/fr/privacy`): every language of the hub. English and French are
 * written by hand (`privacy.*.tsx`, `terms.*.tsx`); the others are the same sections from their words (`words.<lang>.ts`, built by `build.tsx`), so a change of the English text changes them too.
 */
export const LEGAL_LOCALES = ["en", "fr", "es", "de", "zh", "ja", "ru", "ar", "bn", "hi", "pt", "ko"] as const
export type LegalLocale = (typeof LEGAL_LOCALES)[number]
export const isLegalLocale = (locale: string): locale is LegalLocale => (LEGAL_LOCALES as readonly string[]).includes(locale)
