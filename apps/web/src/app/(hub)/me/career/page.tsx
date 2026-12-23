import type { Metadata } from "next"
import Link from "next/link"
import { mostRecent } from "@pbgo/accounts"
import { requireAccount } from "@pbgo/accounts/server"
import { Button } from "@pbgo/ui/platform/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { cn } from "@pbgo/ui/utils"
import { AccountShell } from "@/components/account-shell"
import { CareerPanel } from "@/components/career-panel"
import { GameFilter } from "@/components/game-filter"
import { GameRecord } from "@/components/game-record"
import { LevelBadge } from "@/components/level-badge"
import { PhoneCorner } from "@/components/phone-corner"
import { ownProfileHead } from "@/lib/profile-data"
import { memberGames, recentGames } from "@/lib/member-games"
import { memberLocale } from "@/lib/i18n/member-locale"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"

export async function generateMetadata(): Promise<Metadata> {
  return { title: PROFILE_TEXTS[await memberLocale()].career }
}

/** How many finished games the history lists: the latest. */
const HISTORY_GAMES = 50

/**
 * The member's career, a tab of the bar, which says its name (`AccountShell`'s `title`, drawn for a screen reader alone from `md`): the history of the games they finished, the latest first, on the left, in a page wider than the other pages of an account (`AccountShell wide`), and on the right their ranks and their figures. A row of buttons over the history, one for each game they
 * finished (`GameFilter`, in the order they were played in, the latest first, whichever game the career is narrowed to: `recentGames`), narrows the career to a game: `?game=<slug>` (the link of a game's page, "See history", lands on it), and the right side is then that game's figures and its rank with the bar toward the next division; for every game it is their figures over all of them, then the rank in each game they rated,
 * all as small cards (`CareerPanel`). The member's level is at the top right of the page: over the right side from `lg`, at the end of the row of buttons under it, and in the row of their picture on a phone with the tab bar (`PhoneCorner`). With one game played there is nothing to narrow to, and the right side is that game's. From `lg` only the history scrolls: the room under the bar (pinned by `AccountShell`), the row of buttons (`sticky` under the bar, which fades the rows out as they go under it, and where the history has its room above the first row) and the right side (`sticky` too,
 * which scrolls on its own when it is taller than the window, with a quarter of a rem of room round it so that the ring and the shadow of its cards are not cut by that scroll) stay in view, the history ending above a margin at the foot of the window (3.5rem, the foot of the page too: a bar of the page's black over its last rows, with a fade over it, which the cards stop short of too; the cookie banner floats over them); the focus of a row that is under them scrolls clear of them (`scroll-pt-48` of the page). Under `lg` nothing sticks, and the right
 * side comes between the row and the history, in a single column that is `grid-cols-1` (a track that may be narrower than what is in it), so that a long name beside a long rank cannot widen the page (the left side is `contents` there, so that its two parts are the grid's own). The games are the recorded ones (PLT-13: `memberGames`): a game that is being played is a table,
 * which the home lists, and is not part of a career yet.
 */
export default async function CareerPage({ searchParams }: { searchParams: Promise<{ game?: string | string[] }> }) {
  const account = await requireAccount("/me/career")
  const { game } = await searchParams
  const asked = typeof game === "string" && game !== "" ? game : undefined
  // The order of the row of games is the one they were played in, whichever game the career is narrowed to: it is read apart from the history
  const [first, recent, head] = await Promise.all([memberGames(account, HISTORY_GAMES, asked), recentGames(account), ownProfileHead(account)])
  let member = first
  // A game they have not finished one of (a link written by hand) narrows nothing: the history is the whole one
  const filter = asked !== undefined && member.perGame.some((row) => row.slug === asked) ? asked : null
  if (asked !== undefined && filter === null) member = await memberGames(account, HISTORY_GAMES)
  const { games, perGame, ranks } = member
  const selected = filter ?? (perGame.length === 1 ? (perGame[0]?.slug ?? null) : null)
  const filterGames = mostRecent(perGame, recent).map(({ slug, name }) => ({ slug, name }))
  const filtered = filterGames.length > 1
  const locale = await memberLocale()
  const t = PROFILE_TEXTS[locale]
  const level = t.level(head.level.level)

  return (
    <AccountShell wide title={t.career}>
      <PhoneCorner text={level} />
      <div className="mt-6 grid grid-cols-1 items-start gap-x-8 gap-y-6 md:mt-2 lg:mt-0 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:gap-y-0 lg:[:root:has(&)]:scroll-pt-48">
        <div className="contents lg:block lg:min-w-0">
          <div
            className={cn(
              "order-1 flex items-center justify-between gap-3 lg:items-start",
              !filtered && "lg:hidden",
              "lg:sticky lg:top-(--head) lg:z-10 lg:bg-background lg:after:pointer-events-none lg:after:absolute lg:after:inset-x-0 lg:after:top-full lg:after:h-6 lg:after:bg-[linear-gradient(to_bottom,var(--background),transparent)]",
            )}
          >
            {filtered && <GameFilter games={filterGames} selected={filter} locale={locale} className="min-w-0 flex-1" />}
            <div className="ml-auto max-md:[html[data-tab-bar]_&]:hidden lg:hidden">
              <LevelBadge text={level} />
            </div>
          </div>
          <section aria-label={t.history} className={filtered ? "order-3 lg:pt-6 lg:pb-20" : "order-3 lg:pb-20"}>
            {games.length > 0 ? (
              <div className="flex flex-col gap-3">
                {games.map((played) => (
                  <GameRecord key={played.id} game={played} timeFormat={account.preferences.timeFormat} locale={locale} />
                ))}
              </div>
            ) : (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>{t.noFinishedTitle}</EmptyTitle>
                  <EmptyDescription>{t.noFinishedText}</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button asChild>
                    <Link href="/games">{t.pickGame}</Link>
                  </Button>
                </EmptyContent>
              </Empty>
            )}
          </section>
          <div aria-hidden className="hidden lg:sticky lg:bottom-0 lg:z-10 lg:-mt-14 lg:block lg:h-14 lg:bg-background lg:before:absolute lg:before:inset-x-0 lg:before:bottom-full lg:before:h-6 lg:before:bg-[linear-gradient(to_top,var(--background),transparent)]" />
        </div>
        {/* The level is the first line of the right side from `lg`, level with the row of buttons, so that the cards start where the history does */}
        <div className="order-2 lg:sticky lg:top-[calc(var(--head)-0.25rem)] lg:-m-1 lg:max-h-[calc(100svh-var(--head)-3rem)] lg:overflow-y-auto lg:p-1">
          <div className="mb-6 flex justify-end max-lg:hidden">
            <LevelBadge text={level} />
          </div>
          <CareerPanel selected={selected} ranks={ranks} perGame={perGame} locale={locale} />
        </div>
      </div>
    </AccountShell>
  )
}
