import type { ReactNode } from "react"
import Link from "next/link"
import { figuresOf, initialsOf, profilePath, type GameTotals } from "@pbgo/accounts"
import type { MemberCareer } from "@pbgo/core/server/standings"
import { Avatar, AvatarFallback, AvatarImage } from "@pbgo/ui/platform/avatar"
import { Progress } from "@pbgo/ui/platform/progress"
import { RankEmblem } from "@pbgo/ui/platform/rank-emblem"
import { StatBarLabel, StatBarValue } from "@pbgo/ui/platform/stat-bar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { rankLabel } from "@pbgo/ui/ranks"
import { lengthOf, winRate } from "@pbgo/ui/results"
import { cn } from "@pbgo/ui/utils"
import { GameThumb } from "@/components/game-record"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import type { SiteLocale } from "@/lib/i18n/locales"
import { PROFILE_TEXTS, type ProfileTexts } from "@/lib/i18n/profile"
import { uiWordsOf } from "@/lib/i18n/ui-words"
import type { MemberRank } from "@/lib/member-games"

// The parts of the career that are not the history, each a server component that draws what the page gives it: the overview (`CareerOverview`: the rank, the level and the share of games won over four figures), the games the member plays the most (`CareerGames`), the calendar of what they played each day (`CareerActivity`) and the people
// they play with (`CareerPartners`). For every game or for the one the career is narrowed to: the page picks the numbers.

/** The colour of a share of games won: green from one game in two, the text's own under it. No red: at a table of four, one in four is a fair share. */
const rateTone = (rate: number | null): string | undefined => (rate !== null && rate >= 50 ? "text-success" : undefined)

/** The surface of a part. */
const SURFACE = "rounded-3xl bg-card text-card-foreground shadow-surface"

/** A part of the career under its name, with what it counts beside the name, small and quiet. */
export function CareerSection({ title, note, className, children }: { title: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={cn("flex min-w-0 flex-col gap-3", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1">
        <h2 className="font-heading text-lg">{title}</h2>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  )
}

/** The share of games won, as a ring that fills from its top, the share written in the middle of it. */
function WinRing({ value, label }: { value: number | null; label: string }) {
  return (
    <div role="img" aria-label={`${label}, ${value === null ? "—" : `${value}%`}`} className="relative size-20 shrink-0">
      <svg viewBox="0 0 80 80" aria-hidden="true" className="size-full -rotate-90">
        <circle cx="40" cy="40" r="35" fill="none" strokeWidth="6" className="stroke-muted" />
        {value !== null && value > 0 && <circle cx="40" cy="40" r="35" fill="none" strokeWidth="6" strokeLinecap={value < 100 ? "round" : "butt"} pathLength={100} strokeDasharray={`${value} 100`} className="stroke-success" />}
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-heading text-lg tabular-nums">
        {value === null ? "—" : `${value}%`}
      </span>
    </div>
  )
}

/**
 * The first card of the career. At its top the rank, large, with its emblem: the best one the member has, with the game it is in, or the one of the game the career is narrowed to with the bar toward the next division; then the level, which a phone with the tab bar has at the top of its screen already, and the ring of the games won. Under
 * them four figures: the games, the time played, the average place and the longest run of wins. The emblem also lights the corner of the card, blurred.
 */
export function CareerOverview({ selected, ranks, perGame, level, career, locale }: { selected: string | null; ranks: readonly MemberRank[]; perGame: readonly GameTotals[]; level: number; career: MemberCareer; locale: SiteLocale }) {
  const t = PROFILE_TEXTS[locale]
  const page = GAME_PAGE_TEXTS[locale]
  const game = selected === null ? null : (perGame.find((row) => row.slug === selected) ?? null)
  const figures = figuresOf(game ? [game] : perGame)
  // The ranks come the highest first
  const entry = (game ? ranks.find((rank) => rank.slug === game.slug) : ranks[0]) ?? null
  const progress = game ? (entry?.progress ?? null) : null
  const tiles = [
    { label: t.stat.played, value: String(figures.played) },
    { label: t.stat.time, value: figures.seconds > 0 ? lengthOf(figures.seconds, uiWordsOf(locale)) : "—" },
    { label: t.avgPlace, value: career.averagePlace === null ? "—" : career.averagePlace.toLocaleString(locale, { maximumFractionDigits: 1 }) },
    { label: t.bestStreak, value: career.bestStreak > 0 ? String(career.bestStreak) : "—" },
  ]
  return (
    <section aria-label={t.stats} className={cn(SURFACE, "relative overflow-hidden p-4 md:p-6")}>
      {entry && <RankEmblem rank={entry.rank} className="pointer-events-none absolute -top-24 -left-16 size-72 opacity-20 blur-3xl" />}
      <div className="relative flex items-center gap-x-5 md:gap-x-8">
        <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-5">
          <RankEmblem rank={entry?.rank ?? null} className="size-14 md:size-20" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm text-muted-foreground">{game ? t.rank : t.bestRank}</span>
            <span className="font-heading text-2xl leading-8 md:text-3xl md:leading-10">{entry ? rankLabel(entry.rank) : page.unranked}</span>
            {!game && entry && <span className="truncate text-sm text-muted-foreground">{entry.name}</span>}
            {progress && (
              <span className="mt-2 flex max-w-72 items-center gap-3">
                <Progress value={(progress.points / progress.needed) * 100} aria-label={page.rankPoints} aria-valuetext={page.pointsOf(progress.points, progress.needed)} className="h-1 flex-1" />
                <span aria-hidden="true" className="text-xs text-muted-foreground tabular-nums">
                  {progress.points}/{progress.needed}
                </span>
              </span>
            )}
          </div>
        </div>
        <span className="font-heading text-xl whitespace-nowrap max-md:hidden md:text-2xl">{t.level(level)}</span>
        <div className="flex items-center gap-4">
          <WinRing value={figures.winRate} label={t.winRate} />
          <span className="text-sm text-muted-foreground tabular-nums max-md:sr-only">{t.wins(figures.wins)}</span>
        </div>
      </div>
      <dl className="relative mt-5 grid grid-cols-2 gap-2 md:mt-6 md:grid-cols-4">
        {tiles.map(({ label, value }) => (
          <div key={label} className="flex min-w-0 flex-col-reverse justify-end rounded-2xl bg-muted/60 px-4 py-3">
            <dt className="truncate text-xs leading-4 text-muted-foreground" title={label}>
              {label}
            </dt>
            <dd>
              <StatBarValue className="whitespace-nowrap">{value}</StatBarValue>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** How many games the table of the most played ones lists: the others are in the row of games, over it. */
const TOP_GAMES = 5

/** The games the member plays the most, a line each: the game, the rank in it, how many games they finished, the share they won and the time they spent. A press on a line narrows the career to the game. */
export function CareerGames({ perGame, ranks, locale }: { perGame: readonly GameTotals[]; ranks: readonly MemberRank[]; locale: SiteLocale }) {
  const t = PROFILE_TEXTS[locale]
  const number = "text-right tabular-nums"
  return (
    <CareerSection title={t.topGames}>
      <div className={cn(SURFACE, "overflow-hidden py-1")}>
        <Table>
          <TableHeader className="[&_th]:h-10 [&_th]:text-xs [&_th]:font-normal [&_th]:text-muted-foreground">
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">{t.gamesNav}</TableHead>
              <TableHead>{t.rank}</TableHead>
              <TableHead className="text-right">{t.stat.played}</TableHead>
              <TableHead className="text-right max-md:pr-4">{t.winRate}</TableHead>
              <TableHead className="pr-4 text-right max-md:hidden">{t.stat.time}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {perGame.slice(0, TOP_GAMES).map((game) => {
              const rank = ranks.find((entry) => entry.slug === game.slug)?.rank ?? null
              const rate = winRate(game.wins, game.played)
              return (
                <TableRow key={game.slug} className="relative">
                  {/* The name gives way first: the figures are what the table is for */}
                  <TableCell className="w-full max-w-0 pl-4">
                    <Link href={`/me/career?game=${encodeURIComponent(game.slug)}`} scroll={false} className="flex items-center gap-3 outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/30 focus-visible:after:ring-inset">
                      <GameThumb slug={game.slug} name={game.name} className="size-8" />
                      <span className="truncate font-medium">{game.name}</span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    {rank ? (
                      <span className="flex items-center gap-2" title={rankLabel(rank)}>
                        <RankEmblem rank={rank} className="size-6" />
                        <span className="max-md:sr-only">{rankLabel(rank)}</span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className={number}>{game.played}</TableCell>
                  <TableCell className={cn(number, "max-md:pr-4", rateTone(rate))}>{rate === null ? "—" : `${rate}%`}</TableCell>
                  <TableCell className={cn(number, "pr-4 text-muted-foreground max-md:hidden")}>{game.seconds ? lengthOf(game.seconds, uiWordsOf(locale)) : "—"}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </CareerSection>
  )
}

/** The four strengths of a day that was played, from the quietest, and none for a day with no game: one hue, stronger with the games. */
const STRENGTHS = ["bg-muted", "bg-success/30", "bg-success/50", "bg-success/75", "bg-success"]
/** The strength of a day with this many games: one, two, three or four, then five and more. */
const strengthOf = (games: number): string => STRENGTHS[games === 0 ? 0 : games === 1 ? 1 : games === 2 ? 2 : games <= 4 ? 3 : 4]!

/**
 * The calendar of the last weeks: a column for each week, from its Monday, and a cell for each day, the stronger the more games were finished on it; what a day holds is under the pointer, and the history lists the games themselves. The months are over the week they start in, and every other day is named at the left. The days are in UTC, as the dates of the history.
 */
export function CareerActivity({ activity, locale }: { activity: MemberCareer["activity"]; locale: SiteLocale }) {
  const t = PROFILE_TEXTS[locale]
  const tag = locale === "en" ? "en-GB" : locale
  const format = (options: Intl.DateTimeFormatOptions) => {
    const made = new Intl.DateTimeFormat(tag, { ...options, timeZone: "UTC" })
    return (day: string) => made.format(new Date(day))
  }
  const [month, weekday, full] = [format({ month: "short" }), format({ weekday: "short" }), format({ day: "numeric", month: "long" })]
  const weeks = Array.from({ length: Math.ceil(activity.length / 7) }, (_, index) => activity.slice(index * 7, index * 7 + 7))
  const total = activity.reduce((sum, day) => sum + day.games, 0)
  // A month is named over the first week that starts in it
  const monthOver = (index: number): string | null => {
    const [day, before] = [weeks[index]?.[0]?.day, weeks[index - 1]?.[0]?.day]
    return day && (before ? before.slice(0, 7) !== day.slice(0, 7) : weeks[1]?.[0]?.day.slice(0, 7) === day.slice(0, 7)) ? month(day) : null
  }
  return (
    <CareerSection title={t.activity} note={t.activityNote}>
      <div className={cn(SURFACE, "flex flex-col gap-4 p-4 text-xs text-muted-foreground")}>
        <div role="img" aria-label={`${t.activity}, ${t.activityNote}: ${t.games(total)}`} className="flex gap-1">
          <div aria-hidden="true" className="mr-1 grid grid-rows-[1rem_repeat(7,minmax(0,1fr))] gap-1">
            <span />
            {weeks[0]?.map((day, index) => (
              <span key={day.day} className={cn("flex items-center whitespace-nowrap", index % 2 === 1 && "invisible")}>
                {weekday(day.day)}
              </span>
            ))}
          </div>
          {weeks.map((week, index) => (
            <div key={week[0]?.day} className="flex min-w-0 flex-1 flex-col gap-1">
              <span aria-hidden="true" className="h-4 whitespace-nowrap">
                {monthOver(index)}
              </span>
              {week.map((day) => (
                <span
                  key={day.day}
                  title={`${full(day.day)} · ${day.games === 0 ? t.games(0) : [t.games(day.games), t.wins(day.wins), ...(day.seconds > 0 ? [lengthOf(day.seconds, uiWordsOf(locale))] : [])].join(" · ")}`}
                  className={cn("aspect-square rounded-sm", strengthOf(day.games))}
                />
              ))}
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="flex items-center justify-between gap-3">
          <span className="tabular-nums">{t.games(total)}</span>
          <span className="flex items-center gap-1">
            <span className="mr-1">{t.fewer}</span>
            {STRENGTHS.map((strength) => (
              <span key={strength} className={cn("size-3 rounded-xs", strength)} />
            ))}
            <span className="ml-1">{t.more}</span>
          </span>
        </div>
      </div>
    </CareerSection>
  )
}

/** One figure of a partner: what it counts, small, and the figure under it. */
function Figure({ label, value, tone, end }: { label: string; value: string; tone?: string; end?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col", end && "items-end")}>
      <StatBarLabel className="truncate tracking-normal normal-case">{label}</StatBarLabel>
      <span className={cn("font-heading tabular-nums", tone)}>{value}</span>
    </div>
  )
}

type PartnerRow = MemberCareer["partners"][number]

function Partner({ partner, t, locale }: { partner: PartnerRow; t: ProfileTexts; locale: SiteLocale }) {
  const body = (
    <>
      <Avatar className="size-10">
        {partner.avatarUrl && <AvatarImage src={partner.avatarUrl} alt="" referrerPolicy="no-referrer" />}
        <AvatarFallback className="ph-mask">{initialsOf(partner.nickname)}</AvatarFallback>
      </Avatar>
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="flex items-baseline justify-between gap-3">
          <span className="ph-mask truncate font-medium">{partner.nickname}</span>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{t.games(partner.games)}</span>
        </span>
        <span className="flex justify-between gap-4">
          <Figure label={t.avgPlace} value={partner.averagePlace === null ? "—" : partner.averagePlace.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} />
          <Figure label={t.winRate} value={`${partner.winRate}%`} tone={rateTone(partner.winRate)} end />
        </span>
      </span>
    </>
  )
  const row = "flex items-start gap-3 px-4 py-3"
  return partner.handle ? (
    <Link href={profilePath(partner.handle, "history")} className={cn(row, "outline-none transition-colors duration-fast hover:bg-muted/50 focus-visible:bg-muted/50")}>
      {body}
    </Link>
  ) : (
    <div className={row}>{body}</div>
  )
}

/** The people the member plays with the most: how many games they finished together and, at those tables, where each came on average and the share of games each won. A person leads to their profile. */
export function CareerPartners({ partners, locale }: { partners: MemberCareer["partners"]; locale: SiteLocale }) {
  const t = PROFILE_TEXTS[locale]
  return (
    <CareerSection title={t.partners} note={t.partnersNote}>
      <div className={cn(SURFACE, "overflow-hidden py-1")}>
        {partners.length > 0 ? (
          <ul>
            {partners.map((partner) => (
              <li key={partner.handle ? `${partner.handle.nickname}#${partner.handle.tag}` : partner.nickname}>
                <Partner partner={partner} t={t} locale={locale} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-3 text-sm text-muted-foreground">{t.nobodyYet}</p>
        )}
      </div>
    </CareerSection>
  )
}
