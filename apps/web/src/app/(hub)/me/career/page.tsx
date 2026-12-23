import type { Metadata } from "next"
import Link from "next/link"
import { mostRecent, type PlayedGame } from "@pbgo/accounts"
import { requireAccount } from "@pbgo/accounts/server"
import { Button } from "@pbgo/ui/platform/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { AccountShell } from "@/components/account-shell"
import { CareerActivity, CareerGames, CareerOverview, CareerPartners, CareerSection } from "@/components/career-parts"
import { CareerViews } from "@/components/career-views"
import { GameFilter } from "@/components/game-filter"
import { GameRecord } from "@/components/game-record"
import { PhoneCorner } from "@/components/phone-corner"
import { dayLabel } from "@/lib/account-data"
import { ownProfileHead } from "@/lib/profile-data"
import { memberCareer, memberGames, recentGames } from "@/lib/member-games"
import { memberLocale } from "@/lib/i18n/member-locale"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"

export async function generateMetadata(): Promise<Metadata> {
  return { title: PROFILE_TEXTS[await memberLocale()].career }
}

/** How many finished games the history lists: the latest. */
const HISTORY_GAMES = 50

/** The games of a history by the day they ended (UTC, as their dates are written), the latest day first, as the history comes. */
function byDay(games: readonly PlayedGame[]): { day: string; games: PlayedGame[] }[] {
  const days = new Map<string, PlayedGame[]>()
  for (const game of games) {
    const day = new Date(game.playedAt).toISOString().slice(0, 10)
    days.set(day, [...(days.get(day) ?? []), game])
  }
  return [...days].map(([day, list]) => ({ day, games: list }))
}

/**
 * The member's career, a tab of the bar, which says its name (`AccountShell`'s `title`, drawn for a screen reader alone from `md`), in a page wider than the other pages of an account. At its top, clear of the bar, a row of buttons, one for each game they finished (`GameFilter`, in the order they were played in, the latest first, whichever game the career is
 * narrowed to: `recentGames`), narrows everything under it to a game: `?game=<slug>`; it stays under the bar from `md` while the page scrolls. Then (`CareerViews`) the overview (the rank, the level, the share of games won, four figures), the games they play the most, the calendar of the last two months, the people they play with and the history of
 * the games they finished, by day. On a phone the history is a view of its own, beside the figures: `?view=history` (the link of a game's page, "See history") opens on it. With one game played there is nothing to narrow to, and the figures are that game's. The member's level is in the overview, and in the row of their picture on a phone with the tab
 * bar (`PhoneCorner`). The games are the recorded ones (PLT-13: `memberGames`, `memberCareer`): a game that is being played is a table, which the home lists, and is not part of a career yet.
 */
export default async function CareerPage({ searchParams }: { searchParams: Promise<{ game?: string | string[]; view?: string | string[] }> }) {
  const account = await requireAccount("/me/career")
  const { game, view } = await searchParams
  const asked = typeof game === "string" && game !== "" ? game : undefined
  // The order of the row of games is the one they were played in, whichever game the career is narrowed to: it is read apart from the history
  let [member, career] = await Promise.all([memberGames(account, HISTORY_GAMES, asked), memberCareer(account, asked)])
  const [recent, head] = await Promise.all([recentGames(account), ownProfileHead(account)])
  // A game they have not finished one of (a link written by hand) narrows nothing: the career is the whole one
  const filter = asked !== undefined && member.perGame.some((row) => row.slug === asked) ? asked : null
  if (asked !== undefined && filter === null) [member, career] = await Promise.all([memberGames(account, HISTORY_GAMES), memberCareer(account)])
  const { games, perGame, ranks } = member
  const selected = filter ?? (perGame.length === 1 ? (perGame[0]?.slug ?? null) : null)
  const filterGames = mostRecent(perGame, recent).map(({ slug, name }) => ({ slug, name }))
  const locale = await memberLocale()
  const t = PROFILE_TEXTS[locale]

  return (
    <AccountShell wide title={t.career}>
      <PhoneCorner text={t.level(head.level.level)} />
      <div className="mt-6 flex flex-col gap-6 md:mt-8">
        {filterGames.length > 1 && (
          <div className="md:sticky md:top-(--head) md:z-10 md:-mx-1 md:bg-background md:px-1 md:after:pointer-events-none md:after:absolute md:after:inset-x-0 md:after:top-full md:after:h-6 md:after:bg-[linear-gradient(to_bottom,var(--background),transparent)]">
            <GameFilter games={filterGames} selected={filter} locale={locale} />
          </div>
        )}
        {games.length > 0 ? (
          <CareerViews
            initial={view === "history" ? "history" : "stats"}
            label={t.career}
            names={{ stats: t.stats, history: t.history }}
            stats={
              <>
                <CareerOverview selected={selected} ranks={ranks} perGame={perGame} level={head.level.level} career={career} locale={locale} />
                {selected === null && <CareerGames perGame={perGame} ranks={ranks} locale={locale} />}
              </>
            }
            aside={
              <>
                <CareerActivity activity={career.activity} locale={locale} />
                <CareerPartners partners={career.partners} locale={locale} />
              </>
            }
            history={
              <CareerSection title={t.history}>
                <div className="flex flex-col gap-6">
                  {byDay(games).map(({ day, games: played }) => (
                    <section key={day} aria-label={dayLabel(day, locale)} className="flex flex-col gap-2">
                      <div className="flex items-baseline justify-between gap-3 px-1 text-sm text-muted-foreground tabular-nums">
                        <h3 className="text-foreground">{dayLabel(day, locale)}</h3>
                        <span>
                          {t.games(played.length)} · {t.wins(played.filter((one) => one.result === "won").length)}
                        </span>
                      </div>
                      {played.map((one) => (
                        <GameRecord key={one.id} game={one} timeFormat={account.preferences.timeFormat} locale={locale} />
                      ))}
                    </section>
                  ))}
                </div>
              </CareerSection>
            }
          />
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
      </div>
    </AccountShell>
  )
}
