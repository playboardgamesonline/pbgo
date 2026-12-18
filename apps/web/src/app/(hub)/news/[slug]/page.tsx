import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getArticles } from "@pbgo/catalog/server"
import { ArticleView } from "@/components/news-view"
import { articleMetadata } from "@/lib/i18n/news-metadata"

export const revalidate = 600

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const article = (await getArticles()).find((a) => a.slug === slug)
  return article ? articleMetadata(article, "en") : { title: "News" }
}

/** `/news/<slug>`: one news in English (each other language: `(hub)/intl/[lang]/news/[slug]`). Static, rebuilt with the news. */
export default async function ArticlePage({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params
  const article = (await getArticles()).find((a) => a.slug === slug)
  if (!article) notFound()
  return <ArticleView article={article} locale="en" />
}
