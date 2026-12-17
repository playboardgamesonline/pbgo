// The languages the hub's own pages are written in, each under an address of its own: English at the path itself (`/about`), every other language under its code (`/fr/about`, `/ja/about`).
// They are the platform's thirteen (`PLATFORM_LANGUAGES` of `@pbgo/accounts`) but for English (UK), a regional form of English that reads the English page. The address decides the
// language of the page, never the visitor's cookie, so that a crawler and a visitor see the same page (as on a game's French page, `docs/catalog.md`). Pure: the navbar reads it in the browser.

/** The languages of the hub's pages, English first: it is the default, at the address with no prefix. */
export const SITE_LOCALES = ["en", "fr", "es", "de", "zh", "ja", "ru", "ar", "bn", "hi", "pt", "ko"] as const
export type SiteLocale = (typeof SITE_LOCALES)[number]

/** The languages that have a prefix: all but English. Each is a route of the site, so none can be a game's slug (`RESERVED_SLUGS`). */
export const PREFIXED_LOCALES = SITE_LOCALES.filter((locale): locale is Exclude<SiteLocale, "en"> => locale !== "en")

/** Each language in its own words, for the links from a page to the same page in the other languages. */
export const LOCALE_NAMES: Record<SiteLocale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
  zh: "中文",
  ja: "日本語",
  ru: "Русский",
  ar: "العربية",
  bn: "বাংলা",
  hi: "हिन्दी",
  pt: "Português",
  ko: "한국어",
}

export const isSiteLocale = (value: string): value is SiteLocale => (SITE_LOCALES as readonly string[]).includes(value)

/** The way a language is written: Arabic from right to left, the others from left to right. */
export const directionOf = (locale: SiteLocale): "rtl" | "ltr" => (locale === "ar" ? "rtl" : "ltr")

/** The address of a page of the hub in a language: the English path, under `/<code>` for another language (`/about` → `/fr/about`, `/` → `/fr`). */
export function localizedPath(path: string, locale: SiteLocale): string {
  if (locale === "en") return path
  return `/${locale}${path === "/" ? "" : path}`
}

/**
 * The folder the pages in another language are served from: `/fr/games` is rewritten to `/intl/fr/games` (`next.config.ts`), since a `[lang]` segment at the root would clash with the games' `[game]`.
 * The address the visitor reads never has it, and `/intl/…` typed by hand is sent back to the address without it.
 */
export const INTL_FOLDER = "intl"

/**
 * The language of an address and the English path it stands for: `/fr/about` is French and `/about`, `/about` is English and `/about`. Only a prefix that is a language counts, so `/fruits` stays
 * an English path. The served address of a translated page (`/intl/fr/about`, which the server may read while it renders) reads the same as the visitor's.
 */
export function localeOfPath(pathname: string): { locale: SiteLocale; path: string } {
  const match = /^(?:\/intl)?\/([a-z]{2})(?=\/|$)(.*)$/.exec(pathname)
  if (match && match[1] !== "en" && isSiteLocale(match[1]!)) return { locale: match[1] as SiteLocale, path: match[2] || "/" }
  return { locale: "en", path: pathname }
}

/** The hub's pages written in every language: the front page, the games, the pages of the shelves, a game's page, About, the changelog, the news, the Tables and Tournaments tabs, the sign-in and the sign-up. */
const EVERY_LANGUAGE: readonly RegExp[] = [/^\/$/, /^\/games$/, /^\/games\/[a-z0-9-]+$/, /^\/game\/[^/]+$/, /^\/about$/, /^\/changelog$/, /^\/news$/, /^\/news\/[a-z0-9-]+$/, /^\/tables$/, /^\/tournaments$/, /^\/login$/, /^\/signup$/]

/** The legal pages, written in some languages only: the ones of `LEGAL_LOCALES` (`lib/legal-pages.ts`, which this pure file does not import, so the list is said again here and a test keeps the two in step). */
const LEGAL_PAGE = /^\/(privacy|terms)$/
export const LEGAL_PAGE_LOCALES: readonly SiteLocale[] = ["en", "fr", "es", "de", "zh", "ja", "ru", "ar", "bn", "hi", "pt", "ko"]

/** Whether the English page `path` has a version in `locale`. */
export const isTranslated = (path: string, locale: SiteLocale): boolean =>
  locale === "en" || EVERY_LANGUAGE.some((page) => page.test(path)) || (LEGAL_PAGE.test(path) && LEGAL_PAGE_LOCALES.includes(locale))

/**
 * The address of the English page `path` in a language, when that page is written in it (`isTranslated`): `null` when it has no version in that language, and the language picker of the footer then
 * keeps the choice for the visitor and stays on the page.
 */
export function translatedPath(path: string, locale: SiteLocale): string | null {
  return isTranslated(path, locale) ? localizedPath(path, locale) : null
}

/**
 * Where a link of a page in `locale` leads: the page in that language when it is written in it, else the English page. So a French page keeps the visitor in French as far as the French pages go.
 * The query and the anchor are kept (`/games?players=4` → `/fr/games?players=4`).
 */
export function hrefIn(href: string, locale: SiteLocale): string {
  if (locale === "en" || !href.startsWith("/")) return href
  const cut = href.search(/[?#]/)
  const path = cut === -1 ? href : href.slice(0, cut)
  const rest = cut === -1 ? "" : href.slice(cut)
  return isTranslated(path, locale) ? `${localizedPath(path, locale)}${rest}` : href
}
