import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getArticles } from "@pbgo/catalog/server"
import { plainText, readingMinutes } from "@pbgo/catalog/articles"
import { ArticleBody } from "@pbgo/core/components/article-body"
import { SiteFooter } from "@/components/site-footer"

export const revalidate = 600

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const article = (await getArticles()).find((a) => a.slug === slug)
  if (!article) return { title: "News" }
  const description = (article.excerpt || plainText(article.body)).slice(0, 200)
  return {
    title: article.title,
    description,
    alternates: { canonical: `/news/${article.slug}` },
    openGraph: { type: "article", title: article.title, description, publishedTime: article.publishedAt, ...(article.cover ? { images: [`${article.cover}?w=1200&h=630&fit=crop&auto=format`] } : {}) },
  }
}

/** `/news/<slug>`: one article of the platform's news. Static, rebuilt when it is published again. */
export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const article = (await getArticles()).find((a) => a.slug === slug)
  if (!article) notFound()
  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex-1 pt-navbar">
        <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-gutter pt-12 pb-section">
          <Link href="/news" className="text-sm text-muted-foreground hover:text-foreground">
            ← News
          </Link>
          <header className="flex flex-col gap-4">
            <span className="text-sm text-muted-foreground">
              {DAY.format(new Date(article.publishedAt))} · {readingMinutes(article.body)} min read{article.author ? ` · ${article.author}` : ""}
            </span>
            <h1 className="font-heading text-5xl leading-tight">{article.title}</h1>
            {article.excerpt && <p className="text-xl text-muted-foreground">{article.excerpt}</p>}
          </header>
          {article.cover && (
            // eslint-disable-next-line @next/next/no-img-element -- Sanity's image CDN sizes it
            <img src={`${article.cover}?w=1600&auto=format`} alt="" className="w-full rounded-tile object-cover" />
          )}
          <ArticleBody blocks={article.body} />
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
