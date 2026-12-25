import type { Metadata } from "next"
import { type Article, inLanguage, summaryOfArticle } from "@pbgo/catalog/articles"
import { metaDescription } from "@pbgo/catalog/seo"
import { SITE_NAME, SITE_URL } from "@/site"
import { localizedPath, SITE_LOCALES, type SiteLocale } from "./locales"

/** A title of a news on one line: the Studio may break it in two for the page, and a search result or a share card has no line. */
const titleLine = (article: Article, locale: SiteLocale) => inLanguage(article.title, locale).replace(/\s*\n\s*/g, " ")

const shareCover = (article: Article, locale: SiteLocale) => `${inLanguage(article.cover, locale)}?w=1200&h=630&fit=crop&auto=format`

/** The schema.org `NewsArticle` of a news in a language, for a `<script type="application/ld+json">`: what Google reads the headline, the day and the picture of an article from. */
export function articleJsonLd(article: Article, locale: SiteLocale): Record<string, unknown> {
  const url = `${SITE_URL}${localizedPath(`/news/${article.slug}`, locale)}`
  const publisher = { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/` }
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: titleLine(article, locale),
    description: metaDescription(summaryOfArticle(article, locale)),
    image: [shareCover(article, locale)],
    datePublished: article.publishedAt,
    inLanguage: locale,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: publisher,
    publisher,
  }
}

/** The metadata of a news in a language: its title and summary in that language, its own address as canonical, the other languages as `hreflang` alternates, and its cover to share. */
export function articleMetadata(article: Article, locale: SiteLocale): Metadata {
  const path = `/news/${article.slug}`
  const title = titleLine(article, locale)
  const description = metaDescription(summaryOfArticle(article, locale))
  const languages: Record<string, string> = Object.fromEntries(SITE_LOCALES.map((other) => [other, localizedPath(path, other)]))
  languages["x-default"] = path
  return {
    title,
    description,
    alternates: { canonical: localizedPath(path, locale), languages },
    openGraph: { type: "article", siteName: SITE_NAME, title, description, url: localizedPath(path, locale), locale, publishedTime: article.publishedAt, images: [shareCover(article, locale)] },
  }
}
