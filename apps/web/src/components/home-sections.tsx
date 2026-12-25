import Link from "next/link"

import { Button } from "@pbgo/ui/platform/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { GameCard } from "@pbgo/ui/platform/game-card"
import { gameShelves } from "@pbgo/catalog/shelves"
import { ScrollRow } from "@pbgo/ui/platform/scroll-row"
import { Section, SectionAction } from "@pbgo/ui/platform/section"
import type { SearchedGame } from "@/components/game-search"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import { hrefIn, type SiteLocale } from "@/lib/i18n/locales"

/** A game as a row draws it: its card and what the shelves pick it by. */
type ShelvedGame = Omit<SearchedGame, "credits">

// The sections of the home under its search bar, in the order of the page. They are server components: the HTML of the home carries them. None
// has a visible title, what it shows says what it is; each has an `sr-only` heading, so a screen reader still gets the outline of the page.

/**
 * The shelves, the first thing under the search of the home: rows that scroll sideways, each with its title, for a kind of player or of evening (what was added lately, quick games, party games, games for two, for five,
 * cooperative games, bluff and hidden roles, expert games), picked from what the catalog says of each game (`gameShelves`), so that a game the Studio fills in finds its shelves by itself. A shelf with too few games is left out.
 * "This week" is counted from the moment the page is rendered.
 */
export function GameShelves({ games, locale = "en" }: { games: readonly ShelvedGame[]; locale?: SiteLocale }) {
  const t = HUB_TEXTS[locale]
  const shelves = gameShelves(games).map((shelf) => ({ ...shelf, title: t.shelves[shelf.id].heading }))
  if (shelves.length === 0) return null
  return (
    <Section aria-label={t.home.gamesByKind} className="gap-12 pt-10">
      {shelves.map((shelf) => (
        <ScrollRow
          key={shelf.id}
          title={shelf.title}
          scrollLabels={{ back: t.scroll.back(shelf.title), forward: t.scroll.forward(shelf.title) }}
          data-shelf={shelf.id}
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href={hrefIn(shelf.href, locale)} aria-label={t.home.seeAllOf(shelf.title)}>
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
      ))}
    </Section>
  )
}

/** How many games the row of the most popular ones holds. */
export const POPULAR_COUNT = 10

/** The most popular games, in the order of the catalog (its hotness, `order` in the Studio: what Trending sorts by), the live ones first: the first row of `/games`, over the shelves, under the word of that order. */
export function PopularGames({ games, locale = "en" }: { games: readonly ShelvedGame[]; locale?: SiteLocale }) {
  const t = HUB_TEXTS[locale]
  const popular = games.slice(0, POPULAR_COUNT)
  if (popular.length === 0) return null
  const title = t.sort.trending
  return (
    <Section aria-label={title} className="pt-6 pb-0">
      <ScrollRow title={title} scrollLabels={{ back: t.scroll.back(title), forward: t.scroll.forward(title) }} data-shelf="popular">
        {popular.map(({ slug, live, props }) => (
          <GameCard key={slug} {...props} data-game={live ? slug : undefined} />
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
