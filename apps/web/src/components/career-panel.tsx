import type { ReactNode } from "react"
import Link from "next/link"
import { figuresOf, type GameFigures, type GameTotals } from "@pbgo/accounts"
import { Card, CardContent } from "@pbgo/ui/platform/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { RankEmblem } from "@pbgo/ui/platform/rank-emblem"
import { StatBarLabel, StatBarValue } from "@pbgo/ui/platform/stat-bar"
import { rankLabel } from "@pbgo/ui/ranks"
import { lengthOf } from "@pbgo/ui/results"
import { cn } from "@pbgo/ui/utils"
import { GameThumb } from "@/components/game-record"
import { RankProgress } from "@/components/rank-progress"
import type { MemberRank } from "@/lib/member-games"
import type { SiteLocale } from "@/lib/i18n/locales"
import { PROFILE_TEXTS, type ProfileTexts } from "@/lib/i18n/profile"
import { uiWordsOf } from "@/lib/i18n/ui-words"

// What the career says beside the history: the member's figures, then their ranks, as short as they can be said. The figures are small cards, three on a line (`Figures`), with what each counts under it; for every game the last one is the icon of the game they played the most. For every
// game the ranks are one card with a line for each game they rated, the highest first: the game's icon, its name, its rank and the rank's emblem, with no bar and no points, which are the game's own career, where a press on the line leads. The first four are listed and "See all" unrolls the others. For one game (the one the history is narrowed to, or the
// only one they played) its rank comes first, in the middle of a card: the emblem big with the rank's name under it and the bar under that (`RankProgress`, `centered`), and that game's figures are the small cards under it. A member who rated no game has an empty state in place of the ranks. A server component.

/** How many ranks are listed before "See all". */
const RANKS_SHOWN = 4

/** One game's rank as a line: the game's icon and name at the left, the rank and its emblem at the right. A press narrows the career to the game. */
function RankRow({ entry }: { entry: MemberRank }) {
  return (
    <li>
      <Link
        href={`/me/career?game=${encodeURIComponent(entry.slug)}`}
        scroll={false}
        className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-1.5 text-sm outline-none transition-colors duration-fast hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        <GameThumb slug={entry.slug} name={entry.name} className="size-8" />
        <span title={entry.name} className="min-w-0 flex-1 truncate">{entry.name}</span>
        <span className="shrink-0 font-heading">{rankLabel(entry.rank)}</span>
        <RankEmblem rank={entry.rank} className="size-7 text-sm" />
      </Link>
    </li>
  )
}

/** The rank in every game the member rated, the highest first. */
function Ranks({ ranks, t }: { ranks: readonly MemberRank[]; t: ProfileTexts }) {
  if (ranks.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{t.noRankTitle}</EmptyTitle>
          <EmptyDescription>{t.noRankText}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  const more = ranks.slice(RANKS_SHOWN)
  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-2">
        <StatBarLabel>{t.ranks}</StatBarLabel>
        <ul className="flex flex-col">
          {ranks.slice(0, RANKS_SHOWN).map((entry) => (
            <RankRow key={entry.slug} entry={entry} />
          ))}
        </ul>
        {more.length > 0 && (
          <details className="group -mt-2">
            <summary className="-mx-2 flex cursor-pointer list-none items-center rounded-2xl px-2 py-2.5 text-sm text-muted-foreground outline-none transition-colors duration-fast group-open:hidden hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 [&::-webkit-details-marker]:hidden">
              {`${t.seeAll} (${ranks.length})`}
            </summary>
            <ul className="flex flex-col">
              {more.map((entry) => (
                <RankRow key={entry.slug} entry={entry} />
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  )
}

/** The figures, a small card each: the figure with what it counts under it. The game they played the most, by its icon, is for every game, since it says nothing of one; without it the last card takes the two places that are left of its line. */
function Figures({ figures, favourite, locale }: { figures: GameFigures; favourite: GameTotals | null; locale: SiteLocale }) {
  const { stat, stats } = PROFILE_TEXTS[locale]
  const cards: [string, ReactNode][] = [
    [stat.played, figures.played],
    [stat.wins, figures.wins],
    [stat.winRate, figures.winRate === null ? "—" : `${figures.winRate}%`],
    [stat.ranked, figures.rated],
    [stat.time, figures.seconds > 0 ? lengthOf(figures.seconds, uiWordsOf(locale)) : "—"],
    ...(favourite
      ? ([
          [
            stat.most,
            <span key="most" title={favourite.name} className="block">
              <GameThumb slug={favourite.slug} name={favourite.name} className="size-7" />
              <span className="sr-only">{favourite.name}</span>
            </span>,
          ],
        ] as [string, ReactNode][])
      : []),
  ]
  return (
    <dl aria-label={stats} className="grid grid-cols-3 gap-2">
      {cards.map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col-reverse justify-end gap-1 rounded-2xl bg-card p-4 text-card-foreground shadow-surface last:nth-5:col-span-2">
          <dt className="text-xs leading-4 text-muted-foreground">{label}</dt>
          <dd>
            {/* A long time of play ("123 Std. 50") is a size smaller, so that it stays in a card a third as wide as a phone */}
            <StatBarValue className={cn("whitespace-nowrap", typeof value === "string" && value.length > 8 && "text-base")}>{value}</StatBarValue>
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** `selected` is the game the career is narrowed to (its slug), null for every game; `favourite` is the name of the game they played the most. */
export function CareerPanel({ selected, ranks, perGame, favourite, locale = "en" }: { selected: string | null; ranks: readonly MemberRank[]; perGame: readonly GameTotals[]; favourite: string | null; locale?: SiteLocale }) {
  const t = PROFILE_TEXTS[locale]
  const game = selected === null ? null : (perGame.find((row) => row.slug === selected) ?? null)
  const figures = figuresOf(game ? [game] : perGame)
  const rated = game && (ranks.find((entry) => entry.slug === game.slug) ?? null)
  return (
    <aside aria-label={t.ranksAndStats} className="flex flex-col gap-3">
      {game && (
        <Card>
          <CardContent className="flex flex-col gap-6">
            <RankProgress centered rank={rated?.rank ?? null} progress={rated?.progress ?? null} locale={locale} />
          </CardContent>
        </Card>
      )}
      {figures.played > 0 && <Figures figures={figures} favourite={game ? null : (perGame.find((row) => row.name === favourite) ?? null)} locale={locale} />}
      {!game && <Ranks ranks={ranks} t={t} />}
    </aside>
  )
}
