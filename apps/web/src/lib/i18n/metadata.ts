import type { Metadata } from "next"
import { SHARE_IMAGE } from "@/lib/share-image"
import { SITE_NAME } from "@/site"
import { HUB_TEXTS } from "./hub"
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
    // Next replaces the layout's `openGraph` whole, so the site's name and picture are named again
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: localizedPath(path, locale), locale, images: [SHARE_IMAGE] },
  }
}

/** The metadata of the front page in a language (`/`, `/fr`…): the site's name then what it is, whole (no template), its description, and the other languages as alternates. */
export function homeMetadata(locale: SiteLocale): Metadata {
  const { metaTitle, metaDescription } = HUB_TEXTS[locale].home
  const title = `${SITE_NAME} · ${metaTitle}`
  const metadata = localizedMetadata("/", locale, { title, description: metaDescription })
  return { ...metadata, title: { absolute: title } }
}
