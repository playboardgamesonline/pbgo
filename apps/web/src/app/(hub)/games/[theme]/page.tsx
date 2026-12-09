import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { indexEntry } from "@pbgo/catalog/filter"
import { serializeJsonLd, shelfJsonLd } from "@pbgo/catalog/seo"
import { getCatalog } from "@pbgo/catalog/server"
import { SHELF_MIN, SHELF_PAGES, SHELVES, shelfGames, shelfOfSlug } from "@pbgo/catalog/shelves"
import { GameCard } from "@pbgo/ui/platform/game-card"
import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"
import { catalogCardProps } from "@/lib/game-card-props"
import { SHARE_IMAGE } from "@/lib/share-image"
import { SITE_URL } from "@/site"

// The page of a shelf of the home, `/games/<theme>` (`/games/cooperative`, `/games/two-player`…): every game of that kind, for a visitor who searches for a kind of game rather than for one game.
// The shelves and their words are `@pbgo/catalog/shelves` (`SHELF_PAGES`); a shelf with fewer games than a row of the home needs (`SHELF_MIN`) has no page yet (404, not in the sitemap).
// Static, rebuilt with the catalog every ten minutes, like `/games`.

export const revalidate = 600
export const dynamicParams = false

export function generateStaticParams() {
  return SHELVES.map((id) => ({ theme: SHELF_PAGES[id].slug }))
}

async function shelfOf(theme: string) {
  const page = shelfOfSlug(theme)
  if (!page) return null
  const { entries } = await getCatalog()
  const games = shelfGames(
    entries.map((entry) => ({ ...indexEntry(entry), entry })),
    page.id,
  )
  return games.length >= SHELF_MIN ? { page, games } : null
}

export async function generateMetadata({ params }: PageProps<"/games/[theme]">): Promise<Metadata> {
  const shelf = await shelfOf((await params).theme)
  if (!shelf) return {}
  const { page } = shelf
  const url = `/games/${page.slug}`
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    // Next replaces the layout's `openGraph` whole, so the site's picture is named again
    openGraph: { type: "website", url, title: page.title, description: page.description, images: [SHARE_IMAGE] },
  }
}

export default async function ShelfPage({ params }: PageProps<"/games/[theme]">) {
  const shelf = await shelfOf((await params).theme)
  if (!shelf) notFound()
  const { page, games } = shelf

  return (
    <div className="flex min-h-svh flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(shelfJsonLd(SITE_URL, page, games.map(({ entry }) => entry))) }}
      />
      <main className="flex-1">
        <ListPageHeader title={page.heading} description={page.description} />
        <section aria-label={page.heading} className="w-full px-gutter pt-10 pb-section">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {games.map(({ entry }) => (
              <GameCard key={entry.slug} {...catalogCardProps(entry)} />
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
