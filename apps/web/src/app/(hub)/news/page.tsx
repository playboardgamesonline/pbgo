import type { Metadata } from "next"
import { getArticles } from "@pbgo/catalog/server"
import { NewsListView } from "@/components/news-view"
import { localizedMetadata } from "@/lib/i18n/metadata"
import { NEWS_TEXTS } from "@/lib/i18n/news"

export const revalidate = 600

export const metadata: Metadata = localizedMetadata("/news", "en", { title: NEWS_TEXTS.en.title, description: NEWS_TEXTS.en.lead })

/** `/news`: the news of the platform in English, the newest first (each other language: `(hub)/intl/[lang]/news`). Static, rebuilt with the news every ten minutes. Indexable and in the sitemap. */
export default async function NewsPage() {
  return <NewsListView locale="en" articles={await getArticles()} />
}
