import type { Metadata } from "next"
import Link from "next/link"
import { getArticles } from "@pbgo/catalog/server"
import { plainText, readingMinutes } from "@pbgo/catalog/articles"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"

export const revalidate = 600

export const metadata: Metadata = { title: "News", description: "What's new on Play Board Games Online: new games, features and updates.", alternates: { canonical: "/news" } }

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

/**
 * `/news`: the articles of the platform, the newest first, the first one larger (the articles of the platform's Sanity project, written
 * in the gamemaster's News: `@pbgo/catalog/articles`). Static, rebuilt with the articles every ten minutes and at once when one is
 * published. Indexable and in the sitemap.
 */
export default async function NewsPage() {
  const articles = await getArticles()
  const [first, ...rest] = articles
  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex-1">
        <ListPageHeader title="News" />
        <section aria-label="Articles" className="mx-auto flex w-full max-w-page flex-col gap-8 px-gutter pt-10 pb-section">
          {!first ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No news yet</EmptyTitle>
                <EmptyDescription>New games and updates will be told here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <Link href={`/news/${first.slug}`} className="group grid overflow-hidden rounded-tile bg-card ring-1 ring-border md:grid-cols-2">
                {first.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Sanity's image CDN sizes it
                  <img src={`${first.cover}?w=1200&h=675&fit=crop&auto=format`} alt="" className="aspect-video size-full object-cover" />
                ) : (
                  <div className="aspect-video bg-muted" />
                )}
                <div className="flex flex-col justify-center gap-3 p-8">
                  <span className="text-sm text-muted-foreground">
                    {DAY.format(new Date(first.publishedAt))} · {readingMinutes(first.body)} min read
                  </span>
                  <h2 className="font-heading text-3xl group-hover:underline group-hover:underline-offset-4">{first.title}</h2>
                  <p className="line-clamp-3 text-muted-foreground">{first.excerpt || plainText(first.body)}</p>
                </div>
              </Link>
              {rest.length > 0 && (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((a) => (
                    <Link key={a.id} href={`/news/${a.slug}`} className="group flex flex-col overflow-hidden rounded-tile bg-card ring-1 ring-border">
                      {a.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element -- Sanity's image CDN sizes it
                        <img src={`${a.cover}?w=640&h=360&fit=crop&auto=format`} alt="" className="aspect-video w-full object-cover" />
                      ) : (
                        <div className="aspect-video bg-muted" />
                      )}
                      <div className="flex flex-col gap-2 p-5">
                        <span className="text-xs text-muted-foreground">{DAY.format(new Date(a.publishedAt))}</span>
                        <h3 className="text-lg group-hover:underline group-hover:underline-offset-4">{a.title}</h3>
                        <p className="line-clamp-2 text-sm text-muted-foreground">{a.excerpt || plainText(a.body)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
