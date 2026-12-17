/**
 * The pages the footer lists, in order, and the pages of the side menu of each legal page: the privacy policy, the cookie policy and the terms of
 * use, each a page of its own under `/legal`. The footer, the sign-in's foot and `LegalView` all read this list, so a new page is added here once. The legal
 * notice, `/legal`, is not in it: nothing links to it for now (see the page).
 */
export const LEGAL_PAGES = [
  { id: "privacy", href: "/legal/privacy", title: "Privacy Policy" },
  { id: "cookies", href: "/legal/cookies", title: "Cookie Policy" },
  { id: "terms", href: "/legal/terms", title: "Terms of Use" },
] as const

/** A page of the legal section that has a text of its own in `lib/legal/`: the three of the footer. */
export type LegalDocId = (typeof LEGAL_PAGES)[number]["id"]

/** A page of the legal section: the three of the footer, and the notice that it does not list. */
export type LegalHref = (typeof LEGAL_PAGES)[number]["href"] | "/legal"

/**
 * The languages the three legal pages are written in, English first (at `/legal/…`), each other one under its prefix (`/fr/legal/privacy`). A legal text is translated only once the owner has
 * read it in French: the other languages of the hub keep the English page, and the language links of its footer stay on it.
 */
export const LEGAL_LOCALES = ["en", "fr"] as const
export type LegalLocale = (typeof LEGAL_LOCALES)[number]
export const isLegalLocale = (locale: string): locale is LegalLocale => (LEGAL_LOCALES as readonly string[]).includes(locale)
