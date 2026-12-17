import type { Metadata } from "next"
import { type Article, inLanguage, summaryOfArticle } from "@pbgo/catalog/articles"
import { SITE_NAME } from "@/site"
import { localizedPath, SITE_LOCALES, type SiteLocale } from "./locales"

/** The metadata of a news in a language: its title and summary in that language, its own address as canonical, the other languages as `hreflang` alternates, and its cover to share. */
export function articleMetadata(article: Article, locale: SiteLocale): Metadata {
  const path = `/news/${article.slug}`
  const title = inLanguage(article.title, locale)
  const description = summaryOfArticle(article, locale).slice(0, 200)
  const languages: Record<string, string> = Object.fromEntries(SITE_LOCALES.map((other) => [other, localizedPath(path, other)]))
  languages["x-default"] = path
  return {
    title,
    description,
    alternates: { canonical: localizedPath(path, locale), languages },
    openGraph: { type: "article", siteName: SITE_NAME, title, description, url: localizedPath(path, locale), locale, publishedTime: article.publishedAt, images: [`${inLanguage(article.cover, locale)}?w=1200&h=630&fit=crop&auto=format`] },
  }
}
