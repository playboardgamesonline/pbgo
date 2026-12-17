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
 * The languages the legal pages are written in, English first (at `/privacy`), each other one under its prefix (`/fr/privacy`). A legal text is translated only once the owner has read it in
 * French: the other languages of the hub keep the English page, and the language links of its footer stay on it.
 */
export const LEGAL_LOCALES = ["en", "fr"] as const
export type LegalLocale = (typeof LEGAL_LOCALES)[number]
export const isLegalLocale = (locale: string): locale is LegalLocale => (LEGAL_LOCALES as readonly string[]).includes(locale)
