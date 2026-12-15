import type { Metadata } from "next"
import { localizedPath, SITE_LOCALES, type SiteLocale } from "./locales"

/**
 * The metadata of a page that the hub writes in every language (`/about`, `/fr/about`…): its title and description in the page's language, its own address as canonical, and the address of each other
 * language as an `hreflang` alternate (English being `x-default` too), so that a search engine shows each reader the page in their language.
 */
export function localizedMetadata(path: string, locale: SiteLocale, { title, description }: { title: string; description: string }): Metadata {
  const languages: Record<string, string> = Object.fromEntries(SITE_LOCALES.map((other) => [other, localizedPath(path, other)]))
  languages["x-default"] = path
  return {
    title,
    description,
    alternates: { canonical: localizedPath(path, locale), languages },
    openGraph: { title, description, url: localizedPath(path, locale), locale },
  }
}
