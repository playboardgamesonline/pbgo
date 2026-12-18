import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getArticles } from "@pbgo/catalog/server"
import { ArticleView } from "@/components/news-view"
import { articleMetadata } from "@/lib/i18n/news-metadata"
import { localeOfParams } from "@/lib/i18n/params"

// A news in another language (`/fr/news/<slug>`…): the English one is `(hub)/news/[slug]/page.tsx`. A news published after the build is drawn on its first visit
export const dynamicParams = true
export const revalidate = 600

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/news/[slug]">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  const { slug } = await params
  const article = (await getArticles()).find((a) => a.slug === slug)
  return article ? articleMetadata(article, locale) : { title: "News" }
}

export default async function ArticlePage({ params }: PageProps<"/intl/[lang]/news/[slug]">) {
  const locale = await localeOfParams(params)
  const { slug } = await params
  const article = (await getArticles()).find((a) => a.slug === slug)
  if (!article) notFound()
  return <ArticleView article={article} locale={locale} />
}
