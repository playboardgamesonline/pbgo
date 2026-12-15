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
 * The language of an address and the English path it stands for: `/fr/about` is French and `/about`, `/about` is English and `/about`. Only a prefix that is a language counts, so `/fruits` stays
 * an English path.
 */
export function localeOfPath(pathname: string): { locale: SiteLocale; path: string } {
  const match = /^\/([a-z]{2})(?=\/|$)(.*)$/.exec(pathname)
  if (match && match[1] !== "en" && isSiteLocale(match[1]!)) return { locale: match[1] as SiteLocale, path: match[2] || "/" }
  return { locale: "en", path: pathname }
}

/** The hub's pages written in every language (`/about` → `/fr/about`…). */
const EVERY_LANGUAGE = new Set(["/about", "/changelog"])

/**
 * The address of the English page `path` in a language, when that page is written in it: About and the changelog in every language, a game's page (`/game/<slug>`) in French too, any page in English.
 * `null` when the page has no version in that language: the language picker of the footer then keeps the choice for the visitor and stays on the page.
 */
export function translatedPath(path: string, locale: SiteLocale): string | null {
  if (locale === "en") return path
  if (EVERY_LANGUAGE.has(path)) return localizedPath(path, locale)
  if (locale === "fr" && /^\/game\/[^/]+$/.test(path)) return localizedPath(path, locale)
  return null
}
