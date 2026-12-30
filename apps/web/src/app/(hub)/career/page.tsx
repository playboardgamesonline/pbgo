import type { Metadata } from "next"
import { HoverLink as Link } from "@/components/hover-link"
import type { PlayedGame } from "@pbgo/accounts"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { requireAccount } from "@pbgo/accounts/server"
import { Button } from "@pbgo/ui/platform/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { readOpenGames } from "@pbgo/core/server/tables"
import { cn } from "@pbgo/ui/utils"
import { AccountShell } from "@/components/account-shell"
import { CareerNav } from "@/components/career-nav"
import { CareerOverview, CareerSection } from "@/components/career-parts"
import { GameRecord } from "@/components/game-record"
import { OpenGames } from "@/components/open-games"
import { dayLabel } from "@/lib/account-data"
import { ownProfileHead } from "@/lib/profile-data"
import { gameLogos, memberCareer, memberGames } from "@/lib/member-games"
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
 * The member's career, a tab of the bar, which says its name (`AccountShell`'s `title`, drawn for a screen reader alone from `md`), in a page wider than the other pages of an account. Its games are its navigation (`CareerNav`): from `md` a column at the left that stays in view, on a phone a line at the top that scrolls sideways; a press on one
 * narrows the page to it, `?game=<slug>`. Beside it, or under it on a phone, the overview (`CareerOverview`: the level, or the rank in the game picked, the share of games won, four figures), then the history of the games they finished, by day (`#history`, where the "See history" button of a game's page leads). With one game played there is nothing to
 * narrow to: no navigation, and the figures are that game's. The calendar of what they played and the people they play with are on their profile. The games are the recorded ones (PLT-13: `memberGames`, `memberCareer`): a game that is not finished is a table, listed above the history (`OpenGames`) and counted in no figure.
 */
export default async function CareerPage({ searchParams }: { searchParams: Promise<{ game?: string | string[] }> }) {
  const account = await requireAccount("/career")
  const { game } = await searchParams
  const asked = typeof game === "string" && game !== "" ? game : undefined
  let [member, career] = await Promise.all([memberGames(account, HISTORY_GAMES, asked), memberCareer(account, asked)])
  const unfinished = isDemoAccount(account) ? [] : await readOpenGames(account.id)
  const head = await ownProfileHead(account)
  // A game they have not finished one of (a link written by hand) narrows nothing: the career is the whole one
  const filter = asked !== undefined && member.perGame.some((row) => row.slug === asked) ? asked : null
  if (asked !== undefined && filter === null) [member, career] = await Promise.all([memberGames(account, HISTORY_GAMES), memberCareer(account)])
  const open = filter === null ? unfinished : unfinished.filter((one) => one.game === filter)
  const { games, perGame, ranks } = member
  const selected = filter ?? (perGame.length === 1 ? (perGame[0]?.slug ?? null) : null)
  const logos = await gameLogos(perGame.map((row) => row.slug))
  const locale = await memberLocale()
  const t = PROFILE_TEXTS[locale]

  return (
    <AccountShell wide title={t.career}>
      <div className="mt-6 md:mt-8">
        {games.length > 0 ? (
          <div className={cn("grid grid-cols-1 gap-6", perGame.length > 1 && "md:grid-cols-[13rem_minmax(0,1fr)] lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-8")}>
            {perGame.length > 1 && <CareerNav games={perGame} logos={logos} selected={filter} locale={locale} />}
            <div className="flex min-w-0 flex-col gap-6 md:gap-8">
              <CareerOverview selected={selected} ranks={ranks} perGame={perGame} level={head.level} career={career} locale={locale} />
              <OpenGames games={open} timeFormat={account.preferences.timeFormat} locale={locale} />
              <CareerSection id="history" title={t.history} className="scroll-mt-28">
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
            </div>
          </div>
        ) : open.length > 0 ? (
          <OpenGames games={open} timeFormat={account.preferences.timeFormat} locale={locale} />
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
