import Link from "next/link"
import { figuresOf, type GameFigures, type GameTotals } from "@pbgo/accounts"
import { Card, CardContent } from "@pbgo/ui/platform/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { RankEmblem } from "@pbgo/ui/platform/rank-emblem"
import { StatBarValue } from "@pbgo/ui/platform/stat-bar"
import { rankLabel } from "@pbgo/ui/ranks"
import { lengthOf } from "@pbgo/ui/results"
import { cn } from "@pbgo/ui/utils"
import { GameThumb } from "@/components/game-record"
import { RankProgress } from "@/components/rank-progress"
import type { MemberRank } from "@/lib/member-games"
import type { SiteLocale } from "@/lib/i18n/locales"
import { PROFILE_TEXTS, type ProfileTexts } from "@/lib/i18n/profile"
import { uiWordsOf } from "@/lib/i18n/ui-words"

// What the career says beside the history, kept low so that the history is not far under it on a phone. First the figures, three small cards on one line (`Figures`): the games, the win rate with the number of wins under it, small, and the time played. Then the ranks. For every game they are small cards too (`Ranks`), one for each
// game they rated, the highest first: the game's icon and the rank's emblem on one line and the rank's name under them, with no bar and no points, which are the game's own career, where a press leads; under `lg` they are one line that scrolls sideways, and from `lg` they are three on a line. For one game (the one the history is
// narrowed to, or the only one they played) it is that game's rank with the bar toward the next division (`RankProgress`). A member who rated no game has an empty state in place of the ranks. A server component.

/** A small card of the panel. */
const SMALL_CARD = "min-w-0 rounded-2xl bg-card p-3 text-card-foreground shadow-surface"

/** The rank in every game the member rated, the highest first, a small card each: a press narrows the career to the game. */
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
  return (
    // On a phone the line runs to the edges of the screen, the fourth card showing its edge where there is one, and the room above and under it is for the ring of the card that has the focus. It is `relative` for the names that are for a screen reader alone:
    // they are placed absolutely, and out of the line they would make the page as wide as every card side by side. A card is a third of the line, and wider for a long rank ("Grandmaster III")
    <ul aria-label={t.ranks} className="relative flex gap-2 max-lg:-mx-gutter max-lg:-my-1 max-lg:overflow-x-auto max-lg:px-gutter max-lg:py-1 max-lg:[scrollbar-width:none] lg:flex-wrap max-lg:[&::-webkit-scrollbar]:hidden">
      {ranks.map((entry) => (
        <li key={entry.slug} className={cn("min-w-max shrink-0", ranks.length > 3 ? "basis-[calc((100%-1.5rem)/3.3)] lg:basis-[calc((100%-1rem)/3)]" : "basis-[calc((100%-1rem)/3)]")}>
          <Link
            href={`/me/career?game=${encodeURIComponent(entry.slug)}`}
            scroll={false}
            title={entry.name}
            className={cn(SMALL_CARD, "flex flex-col gap-1.5 outline-none transition-colors duration-fast hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30")}
          >
            <span className="flex items-center justify-between gap-2">
              <GameThumb slug={entry.slug} name={entry.name} className="size-6" />
              <RankEmblem rank={entry.rank} className="size-6 text-xs" />
            </span>
            <span className="sr-only">{entry.name}</span>
            <span className="text-xs leading-4">{rankLabel(entry.rank)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** The figures, a small card each: the figure, and what it counts under it. The win rate is the figure of the wins, whose number is the line under it ("13 wins"), which says what the rate is. */
function Figures({ figures, locale }: { figures: GameFigures; locale: SiteLocale }) {
  const { stat, stats, winRate, wins } = PROFILE_TEXTS[locale]
  const cards: { label: string; value: string; name?: string }[] = [
    { label: stat.played, value: String(figures.played) },
    { label: wins(figures.wins), value: figures.winRate === null ? "—" : `${figures.winRate}%`, name: winRate },
    { label: stat.time, value: figures.seconds > 0 ? lengthOf(figures.seconds, uiWordsOf(locale)) : "—" },
  ]
  return (
    <dl aria-label={stats} className="grid grid-cols-3 gap-2">
      {cards.map(({ label, value, name }) => (
        <div key={label} className={cn(SMALL_CARD, "flex flex-col-reverse justify-end")}>
          <dt className="relative truncate text-xs leading-4 text-muted-foreground tabular-nums" title={label}>
            {name && <span className="sr-only">{name}, </span>}
            {label}
          </dt>
          <dd className="whitespace-nowrap">
            {/* A long time of play ("123 Std. 50") is a size smaller, so that it stays in a card a third as wide as a phone */}
            <StatBarValue className={cn(value.length > 9 && "text-base leading-7")}>{value}</StatBarValue>
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** `selected` is the game the career is narrowed to (its slug), null for every game. */
export function CareerPanel({ selected, ranks, perGame, locale = "en" }: { selected: string | null; ranks: readonly MemberRank[]; perGame: readonly GameTotals[]; locale?: SiteLocale }) {
  const t = PROFILE_TEXTS[locale]
  const game = selected === null ? null : (perGame.find((row) => row.slug === selected) ?? null)
  const figures = figuresOf(game ? [game] : perGame)
  const rated = game && (ranks.find((entry) => entry.slug === game.slug) ?? null)
  return (
    <aside aria-label={t.ranksAndStats} className="flex flex-col gap-2">
      {figures.played > 0 && <Figures figures={figures} locale={locale} />}
      {game ? (
        <Card size="sm">
          <CardContent className="flex flex-col gap-2">
            <RankProgress rank={rated?.rank ?? null} progress={rated?.progress ?? null} locale={locale} />
          </CardContent>
        </Card>
      ) : (
        <Ranks ranks={ranks} t={t} />
      )}
    </aside>
  )
}
