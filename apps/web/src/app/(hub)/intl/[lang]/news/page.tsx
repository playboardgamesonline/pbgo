import type { Metadata } from "next"
import { getArticles } from "@pbgo/catalog/server"
import { NewsListView } from "@/components/news-view"
import { localizedMetadata } from "@/lib/i18n/metadata"
import { NEWS_TEXTS } from "@/lib/i18n/news"
import { localeOfParams } from "@/lib/i18n/params"

// The news in another language (`/fr/news`…): the English one is `(hub)/news/page.tsx`

export const revalidate = 600

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/news">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  return localizedMetadata("/news", locale, { title: NEWS_TEXTS[locale].title, description: NEWS_TEXTS[locale].lead })
}

export default async function NewsPage({ params }: PageProps<"/intl/[lang]/news">) {
  return <NewsListView locale={await localeOfParams(params)} articles={await getArticles()} />
}
