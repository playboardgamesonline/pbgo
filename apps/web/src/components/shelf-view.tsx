import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { indexEntry } from "@pbgo/catalog/filter"
import { serializeJsonLd, shelfJsonLd } from "@pbgo/catalog/seo"
import { SHELF_MIN, shelfGames, shelfOfSlug } from "@pbgo/catalog/shelves"
import { GameCard } from "@pbgo/ui/platform/game-card"
import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"
import { catalogCardProps } from "@/lib/game-card-props"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import { hrefIn, localizedPath, type SiteLocale } from "@/lib/i18n/locales"
import { localizedMetadata } from "@/lib/i18n/metadata"
import { SITE_URL } from "@/site"
import { getTrendingCatalog } from "@/lib/trending-catalog"

// The page of a shelf of the home, `/games/<theme>` (`/games/cooperative`, `/games/two-player`…, and `/fr/games/cooperative` in another language): every game of that kind, for a visitor who searches for a
// kind of game rather than for one game. The shelves are `@pbgo/catalog/shelves` (`SHELF_PAGES`), their words in each language `HUB_TEXTS[locale].shelves`; the address keeps the English slug in every
// language. A shelf with fewer games than a row of the home needs (`SHELF_MIN`) has no page yet (404, not in the sitemap).

/** The shelf of a page's address with its games, in the page's language; null for no shelf, or one with too few games. */
async function shelfOf(theme: string, locale: SiteLocale) {
  const shelf = shelfOfSlug(theme)
  if (!shelf) return null
  const { entries } = await getTrendingCatalog(locale)
  const games = shelfGames(
    entries.map((entry) => ({ ...indexEntry(entry), entry })),
    shelf.id,
  )
  return games.length >= SHELF_MIN ? { page: { ...shelf, ...HUB_TEXTS[locale].shelves[shelf.id] }, games } : null
}

export async function shelfMetadata(theme: string, locale: SiteLocale): Promise<Metadata> {
  const shelf = await shelfOf(theme, locale)
  if (!shelf) return {}
  const { page } = shelf
  return localizedMetadata(`/games/${page.slug}`, locale, { title: page.title, description: page.description })
}

export async function ShelfView({ theme, locale }: { theme: string; locale: SiteLocale }) {
  const shelf = await shelfOf(theme, locale)
  if (!shelf) notFound()
  const { page, games } = shelf
  const words = GAME_PAGE_TEXTS[locale]

  return (
    <div className="flex min-h-svh flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(shelfJsonLd(SITE_URL, page, games.map(({ entry }) => entry), localizedPath(`/games/${page.slug}`, locale))) }}
      />
      <main className="flex-1">
        <ListPageHeader title={page.heading} description={page.description} back={{ href: hrefIn("/games", locale), label: words.backLabel, text: words.back }} />
        <section aria-label={page.heading} className="w-full px-gutter pt-10 pb-section">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {games.map(({ entry }) => (
              <GameCard key={entry.slug} {...catalogCardProps(entry, locale)} />
            ))}
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
