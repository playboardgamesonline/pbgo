import Link from "next/link"
import { notFound } from "next/navigation"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Card } from "@pbgo/ui/platform/card"
import { blocksToMarkdown, plainText, readingMinutes } from "../../lib/article-body"
import type { GameEntry } from "../../lib/binding"
import { NewsEditor } from "../../components/admin/news-editor"
import { Rise } from "../../components/admin/motion"
import { StatTile } from "../../components/admin/stat-tile"
import { getNews, listNews, NEWS_TOKEN, newsConfigured } from "../../server/news"
import { failed, PlatformFrame, settle, Unavailable } from "./platform"

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" })

function NewButton() {
  return (
    <Button asChild>
      <Link href="/gamemaster/news/new">New article</Link>
    </Button>
  )
}

/** `/gamemaster/news`: every article of the hub, drafts and published, the latest first. */
export async function NewsListPage({ games }: { games: readonly GameEntry[] }) {
  if (!newsConfigured())
    return (
      <PlatformFrame games={games} page="news">
        <Unavailable title="News cannot be written here yet" detail={`Add ${NEWS_TOKEN} (the write token of the platform's Sanity project) to the vault, then run pnpm setup-env.`} />
      </PlatformFrame>
    )
  const items = await settle(listNews)
  return (
    <PlatformFrame games={games} page="news" actions={<NewButton />}>
      {failed(items) ? (
        <Unavailable title="The platform's Sanity project could not be read" detail={items.error} />
      ) : (
        <div className="flex flex-col gap-6">
          <Rise className="grid gap-4 sm:grid-cols-3">
            <StatTile label="Published" value={items.filter((n) => n.publishedAt).length} hint="On the hub" />
            <StatTile label="Drafts" value={items.filter((n) => !n.publishedAt).length} hint="Not on the hub yet" />
            <StatTile label="Changes not live" value={items.filter((n) => n.changed).length} hint="Published, edited since" tone={items.some((n) => n.changed) ? "gold" : undefined} />
          </Rise>
          {items.length === 0 ? (
            <Card className="items-center gap-3 py-12 text-center">
              <p className="text-muted-foreground">No article yet.</p>
              <NewButton />
            </Card>
          ) : (
            <Rise order={1} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {items.map((n) => (
                <Link key={n.id} href={`/gamemaster/news/${n.id}`} className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                  <Card className="h-full gap-0 overflow-hidden pt-0 transition-colors duration-fast ease-standard group-hover:bg-accent/40">
                    {n.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a small picture from Sanity's CDN, one per card
                      <img src={`${n.cover}?w=640&h=320&fit=crop&auto=format`} alt="" className="aspect-[2/1] w-full object-cover" />
                    ) : (
                      <div className="aspect-[2/1] w-full bg-muted" />
                    )}
                    <div className="flex flex-col gap-2 px-6 pt-4">
                      <div className="flex items-center gap-2">
                        <Badge variant={n.publishedAt ? "secondary" : "outline"}>{n.publishedAt ? (n.changed ? "Changes not live" : "Published") : "Draft"}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {n.publishedAt ? DAY.format(new Date(n.publishedAt)) : `Edited ${DAY.format(new Date(n.updatedAt))}`} · {readingMinutes(n.body)} min
                        </span>
                      </div>
                      <span className="line-clamp-2 text-lg">{n.title || "Untitled"}</span>
                      <span className="line-clamp-2 text-sm text-muted-foreground">{n.excerpt || plainText(n.body)}</span>
                    </div>
                  </Card>
                </Link>
              ))}
            </Rise>
          )}
        </div>
      )}
    </PlatformFrame>
  )
}

/** `/gamemaster/news/<id>` (`new` for a new one): the editor of an article. */
export async function NewsEditPage({ games, id }: { games: readonly GameEntry[]; id: string }) {
  if (!newsConfigured()) return NewsListPage({ games })
  const item = id === "new" ? null : await getNews(id)
  if (id !== "new" && !item) notFound()
  return (
    <PlatformFrame games={games} page="news" title={item ? item.title || "Untitled" : "New article"}>
      <NewsEditor
        key={id}
        article={
          item
            ? { id: item.id, title: item.title, slug: item.slug, excerpt: item.excerpt, body: blocksToMarkdown(item.body), author: item.author, cover: item.cover, publishedAt: item.publishedAt, changed: item.changed }
            : { id: null, title: "", slug: "", excerpt: "", body: "", author: "", cover: null, publishedAt: null, changed: false }
        }
      />
    </PlatformFrame>
  )
}
