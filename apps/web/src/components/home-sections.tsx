import { HoverLink as Link } from "@/components/hover-link"

import { Button } from "@pbgo/ui/platform/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { GameCard, RankedGameCard } from "@pbgo/ui/platform/game-card"
import { gameShelves, HOME_SHELVES, type Shelf } from "@pbgo/catalog/shelves"
import { ScrollRow } from "@pbgo/ui/platform/scroll-row"
import { Section, SectionAction } from "@pbgo/ui/platform/section"
import { cn } from "@pbgo/ui/utils"
import type { SearchedGame } from "@/components/game-search"
import { topGames } from "@/lib/games-page"
import { GAMES_PAGE_TEXTS } from "@/lib/i18n/games-page"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"

// The sections of the home under its search bar, in the order of the page. They are server components: the HTML of the home carries them. None
// has a visible title, what it shows says what it is; each has an `sr-only` heading, so a screen reader still gets the outline of the page.

/** One shelf: a row that scrolls sideways, with its title and the way to its own page. */
export function ShelfRow({ shelf, locale = "en" }: { shelf: Shelf<SearchedGame>; locale?: SiteLocale }) {
  const t = HUB_TEXTS[locale]
  const title = t.shelves[shelf.id].heading
  return (
    <ScrollRow
      title={title}
      scrollLabels={{ back: t.scroll.back(title), forward: t.scroll.forward(title) }}
      data-shelf={shelf.id}
      action={
        <Button asChild variant="ghost" size="sm">
          <Link href={hrefIn(shelf.href, locale)} aria-label={t.home.seeAllOf(title)}>
            {t.home.seeAll}
          </Link>
        </Button>
      }
    >
      {/* `data-game` only on the live games: analytics counts the games opened from the home */}
      {shelf.games.map(({ slug, live, props }) => (
        <GameCard key={slug} {...props} data-game={live ? slug : undefined} />
      ))}
    </ScrollRow>
  )
}

/** Shelves one under the other, in a section of their own: what stands between two interludes of `/games`. */
export function ShelfRows({ shelves, locale = "en", className }: { shelves: readonly Shelf<SearchedGame>[]; locale?: SiteLocale; className?: string }) {
  if (shelves.length === 0) return null
  return (
    <Section aria-label={HUB_TEXTS[locale].home.gamesByKind} className={cn("gap-12", className)}>
      {shelves.map((shelf) => (
        <ShelfRow key={shelf.id} shelf={shelf} locale={locale} />
      ))}
    </Section>
  )
}

/**
 * The shelves, the first thing under the search of the home: rows that scroll sideways, each with its title, for a kind of player or of evening (party games, cooperative games, bluff and hidden roles, expert games, games for two), picked from what the
 * catalog says of each game (`gameShelves`), so that a game the Studio fills in finds its shelves by itself. A shelf with too few games is left out.
 */
export function GameShelves({ games, locale = "en" }: { games: readonly SearchedGame[]; locale?: SiteLocale }) {
  return <ShelfRows shelves={gameShelves(games, HOME_SHELVES)} locale={locale} className="pt-10" />
}

/** How many games the row of the most played ones holds. */
export const TOP_COUNT = 10

/** The live games that the most people played in the last 30 days (`players`, by slug: `topGames`), each with its place in a tall figure and that number (a game that has none says nothing): the first row of `/games`. */
export function TopGames({ games, players, locale = "en" }: { games: readonly SearchedGame[]; players: Readonly<Record<string, number>>; locale?: SiteLocale }) {
  const t = HUB_TEXTS[locale]
  const top = topGames(games, players, TOP_COUNT)
  if (top.length === 0) return null
  const title = GAMES_PAGE_TEXTS[locale].top
  return (
    <Section aria-label={title} className="pt-8">
      <ScrollRow ranked title={title} scrollLabels={{ back: t.scroll.back(title), forward: t.scroll.forward(title) }} data-shelf="popular">
        {top.map(({ slug, props }, index) => (
          <RankedGameCard key={slug} rank={index + 1} {...props} activity={players[slug] ? GAMES_PAGE_TEXTS[locale].players(players[slug]) : undefined} data-game={slug} />
        ))}
      </ScrollRow>
    </Section>
  )
}

/**
 * A section with nothing to list yet (the tables and the tournaments in progress, what's new): an empty state that says what is to come
 * (`COMING_SOON`, the words of the page of its tab too), and the way to that page under it, centred. The rows of tables, or the cards of
 * tournaments, will take its place, with the same fade and the same button as the games. It stays on the home so the shape of the platform is
 * there to see.
 */
export function EmptySection({
  id,
  label,
  href,
  action,
  heading,
  description,
}: {
  id: string
  /** The `sr-only` heading of the section. */
  label: string
  /** The page of the section's tab. */
  href: string
  /** The button: "See all tables". */
  action: string
  heading: string
  description: string
}) {
  return (
    <Section aria-labelledby={id} className="items-center gap-6">
      <h2 id={id} className="sr-only">
        {label}
      </h2>
      <Empty className="border p-6">
        <EmptyHeader>
          <EmptyTitle>{heading}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
      </Empty>
      <SectionAction asChild>
        <Link href={href}>{action}</Link>
      </SectionAction>
    </Section>
  )
}
