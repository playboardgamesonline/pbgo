import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { cn } from "@pbgo/ui/utils"
import Link from "next/link"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { Country } from "../../components/admin/flag"
import { Fill } from "../../components/admin/motion"
import { BarList, Funnel } from "../../components/admin/figures"
import { GameCompareTable } from "../../components/admin/game-compare-table"
import { RecapList } from "../../components/admin/recap-list"
import { compareGames, exploreOf, newMembersOf, type RecapGame, type SearchOf } from "../../lib/game-compare"
import type { Rows } from "../../lib/gamemaster-analytics"
import { duration, type Period, percent } from "../../lib/gamemaster-stats"
import { GAMEMASTER_PATH } from "../../lib/admin-nav"
import { FEW_ANSWERS, gameScores, happyOf, type Score, type SurveyAnswer, surveyScore } from "../../lib/survey-scores"
import type { EntryPage, FunnelResult, GameSignals, Insights, SurveyRows } from "../../server/posthog"
import { failed, GameName, NUM, Section, Unavailable } from "./platform"

/*
 * The sections of the platform's dashboard that say what tells the games apart and where people stop: the recap of the last day, the
 * games side by side, the funnels, the hours of the Play search, the pages where visits begin and the countries that play. Each draws
 * what `DashboardPage` read, or says that it could not be read.
 */

type Read<T> = T | { error: string } | null

/** The hours of the search need more than a day to show: they are read over this many days, whatever the period. */
export const COMPARE_DAYS = 30
const DAY = 24 * 3600_000

const Source = () => (
  <CardAction>
    <span className="text-xs text-muted-foreground">PostHog</span>
  </CardAction>
)

const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>

// ---------------------------------------------------------------- The last day

export function RecapSection({ recap, names }: { recap: RecapGame[] | { error: string }; names: Map<string, string> }) {
  if (failed(recap)) return <Unavailable title="The games of the last day could not be read" detail={recap.error} />
  const finished = recap.filter((g) => g.finished).length
  const left = recap.length - finished
  return (
    <Card>
      <CardHeader>
        <CardTitle>Games of the last 24 hours</CardTitle>
        <CardDescription>
          {recap.length === 0 ? "With the scores of every player" : `${NUM.format(finished)} finished${left ? `, ${NUM.format(left)} left before the end` : ""}, Paris time. The winners are in white.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RecapList games={recap} names={Object.fromEntries(names)} />
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------- The games side by side

export function CompareSection({ rows, signals, at, names, days, scores }: { scores: ReadonlyMap<string, Score>; rows: Rows; signals: Read<GameSignals>; at: number; names: Map<string, string>; days: number }) {
  const from = at - days * DAY
  const ph = signals && !failed(signals) ? signals : null
  const games = compareGames(rows.results, ph, ph?.search ?? null, from, at).map((g) => ({ ...g, mark: scores.get(g.game)?.mean ?? null, answers: scores.get(g.game)?.answers ?? 0 }))
  const all = exploreOf(rows.results, from, at)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Compare the games</CardTitle>
        <CardDescription>The same figures side by side, over the same period. Press a column to sort by it. What rests on few people is in grey, and a colour that rests on few tables or answers is faint.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {signals && failed(signals) && <Unavailable title="PostHog could not be read: no games left early and no searches" detail={signals.error} />}
        {games.length === 0 ? <Empty>No game was played.</Empty> : <GameCompareTable games={games} names={Object.fromEntries([...names, ...games.map((g) => [g.game, gameTitle(g.game, names)] as const)])} />}
        {all.players > 0 && (
          <p className="text-sm text-muted-foreground">
            Of the {NUM.format(all.players)} people who finished a game, <span className="text-foreground tabular-nums">{percent(all.severalGames, all.players)}%</span> finished more than one different game and{" "}
            <span className="text-foreground tabular-nums">{percent(all.severalDays, all.players)}%</span> played on more than one day.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------- Funnels

export function FunnelsSection({ funnels, rows, at, period }: { funnels: Read<FunnelResult[]>; rows: Rows | null; at: number; period: Period }) {
  if (funnels === null) return null
  const description = `Where people stop, ${period.long.toLowerCase()}. A step counts the visits that did the ones before it, in that order, with their share of the step before. The same funnels are in PostHog.`
  if (failed(funnels))
    return (
      <Section title="Funnels" description={description}>
        <Unavailable title="PostHog could not be read" detail={funnels.error} />
      </Section>
    )
  const fresh = rows ? newMembersOf(rows, at - period.hours * 3600_000, at) : null
  return (
    <Section title="Funnels" description={description}>
      <div className="grid gap-4 md:grid-cols-2">
        {funnels.map((f) => (
          <Card key={f.def.key}>
            <CardHeader>
              <CardTitle>{f.def.title}</CardTitle>
              <CardDescription>{f.def.description}</CardDescription>
              <Source />
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {f.steps[0]?.count ? <Funnel steps={f.steps.map((s) => ({ label: s.label, value: s.count, hint: s.count && s.medianS !== null ? `${duration(s.medianS)} after the step before (median)` : undefined }))} /> : <Empty>No visit in the period.</Empty>}
              {f.def.key === "signup" && fresh && fresh.accounts > 0 && (
                <p className="text-sm text-muted-foreground">
                  Every account, from the database: {NUM.format(fresh.accounts)} made, <span className="text-foreground tabular-nums">{NUM.format(fresh.played)}</span> finished a game since,{" "}
                  <span className="text-foreground tabular-nums">{NUM.format(fresh.cameBack)}</span> on more than one day.
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </Section>
  )
}

// ---------------------------------------------------------------- The hours of the search

/** The searches of each hour of the day in Paris: the bar is how many, its green foot the ones that found a table. */
export function SearchHours({ hours }: { hours: SearchOf[] }) {
  const max = Math.max(1, ...hours.map((h) => h.searches))
  const total = hours.reduce((n, h) => n + h.searches, 0)
  const matched = hours.reduce((n, h) => n + h.matched, 0)
  return (
    <Card>
      <CardHeader>
        <CardTitle>When people look for a table</CardTitle>
        <CardDescription>
          Searches at each hour in Paris, last {COMPARE_DAYS} days, those that found a table in green{total ? `: ${NUM.format(matched)} of ${NUM.format(total)}, ${percent(matched, total)}%` : ""}
        </CardDescription>
        <Source />
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <Empty>Nobody pressed Play.</Empty>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="flex h-32 items-end gap-1">
              {hours.map((h, i) => (
                <span
                  key={i}
                  role="img"
                  title={`${String(i).padStart(2, "0")}:00 · ${h.searches} searches, ${h.matched} found a table`}
                  aria-label={`${i}:00, ${h.searches} searches, ${h.matched} found a table`}
                  className="flex flex-1 flex-col justify-end gap-px overflow-hidden rounded-t-sm"
                  style={{ height: `${Math.max(1, (h.searches / max) * 100)}%` }}
                >
                  <span className="flex-1 bg-primary/40" />
                  {h.matched > 0 && <span className="bg-success" style={{ height: `${Math.min(100, (h.matched / Math.max(1, h.searches)) * 100)}%` }} />}
                </span>
              ))}
            </div>
            <div className="flex gap-1">
              {hours.map((_, i) => (
                <span key={i} className="flex-1 text-center text-xs text-muted-foreground tabular-nums">
                  {i % 3 === 0 ? i : ""}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------- Where visits begin, and who plays

/** The name of a game: one to come is in the catalog and not in the registry, and its slug says its name well enough. */
export const gameTitle = (slug: string, names: ReadonlyMap<string, string>) => names.get(slug) ?? slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")

/** "Trio" for `/game/trio`, "Trio, an invitation" for `/game/trio/:code`, "Trio (fr)" for `/fr/game/trio`; the address itself for the other pages, "Home" for `/`. */
export function entryLabel(path: string, names: ReadonlyMap<string, string>): string {
  if (path === "/") return "Home"
  const [, lang, slug, code] = /^(?:\/([a-z]{2}))?\/game\/([a-z0-9-]+)(\/:code)?$/.exec(path) ?? []
  if (!slug) return path
  return `${gameTitle(slug, names)}${code ? ", an invitation" : ""}${lang ? ` (${lang})` : ""}`
}

export function EntrySection({ entries, countries, names }: { entries: Read<EntryPage[]>; countries: Insights["countries"] | null; names: Map<string, string> }) {
  if (entries === null) return null
  const most = failed(entries) ? 1 : Math.max(1, ...entries.map((e) => e.visits))
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>Where visits begin</CardTitle>
          <CardDescription>The first page of each visit. &ldquo;Tried&rdquo; and &ldquo;Began&rdquo; are shares of the visits that accepted the cookies, the only ones that can be followed.</CardDescription>
          <Source />
        </CardHeader>
        <CardContent>
          {failed(entries) ? (
            <Unavailable title="PostHog could not be read" detail={entries.error} />
          ) : entries.length === 0 ? (
            <Empty>No visit.</Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Page</TableHead>
                  <TableHead className="text-right">Visits</TableHead>
                  <TableHead className="text-right">Followed</TableHead>
                  <TableHead className="text-right">Tried to play</TableHead>
                  <TableHead className="text-right">Began a game</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e.path}>
                    <TableCell title={e.path}>{entryLabel(e.path, names)}</TableCell>
                    <TableCell className="w-44">
                      <span className="flex items-center gap-3 tabular-nums">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <Fill className="h-full rounded-full bg-series-1" percent={(e.visits / most) * 100} />
                        </span>
                        <span className="w-10 text-right">{NUM.format(e.visits)}</span>
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">{NUM.format(e.followed)}</TableCell>
                    <Share part={e.tried} whole={e.followed} />
                    <Share part={e.began} whole={e.followed} />
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {countries && (
        <Card>
          <CardHeader>
            <CardTitle>Countries that play</CardTitle>
            <CardDescription>People on a board, then visitors, by country</CardDescription>
            <Source />
          </CardHeader>
          <CardContent className="max-h-[36rem] overflow-y-auto">
            {countries.length === 0 ? (
              <Empty>No visitor.</Empty>
            ) : (
              <BarList
                rows={countries.map((c) => ({ key: c.label, label: <Country code={c.label === "Unknown" ? null : c.label} />, value: c.playing, note: `${NUM.format(c.people)} ${c.people === 1 ? "visitor" : "visitors"}` }))}
                fill="bg-series-1/25"
                empty="No visitor."
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

/** A share as a cell on a ground the stronger the higher it is, so that the best pages stand out. */
const Share = ({ part, whole }: { part: number; whole: number }) => (
  <TableCell className="relative text-right tabular-nums" title={`${part} of ${whole}`}>
    {whole > 0 && part > 0 && <span className="absolute inset-x-1 inset-y-1 rounded-md bg-series-1" style={{ opacity: 0.08 + 0.42 * (part / whole) }} aria-hidden="true" />}
    <span className="relative">{whole ? `${percent(part, whole)}%` : "—"}</span>
  </TableCell>
)

// ---------------------------------------------------------------- The surveys

const MEAN = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const WHEN = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })
/** The colour of each mark, that of its face in the survey of the platform, written out whole for Tailwind. */
const MOOD_FILL = ["bg-mood-1", "bg-mood-2", "bg-mood-3", "bg-mood-4", "bg-mood-5"] as const
const MOOD_TEXT = ["text-mood-1", "text-mood-2", "text-mood-3", "text-mood-4", "text-mood-5"] as const
/** How many of the latest answers are listed. */
const LATEST_ANSWERS = 6

/** How many gave each mark, a bar each. */
function Spread({ score }: { score: Score }) {
  const max = Math.max(1, ...score.marks)
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {[5, 4, 3, 2, 1].map((mark) => (
        <li key={mark} className="flex items-center gap-3 tabular-nums">
          <span className="w-3 text-right text-muted-foreground">{mark}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <Fill className={cn("h-full rounded-full", MOOD_FILL[mark - 1])} percent={(score.marks[mark - 1]! / max) * 100} />
          </span>
          <span className="w-6 text-right">{NUM.format(score.marks[mark - 1]!)}</span>
        </li>
      ))}
    </ul>
  )
}

/** Who answered: a member leads to their profile. */
function VoterName({ who }: { who: SurveyAnswer["who"] }) {
  if (!who) return <span className="text-muted-foreground" title="This person did not accept the cookies, so PostHog does not know who they are">Unknown</span>
  if (!who.memberId) return <span className="truncate">{who.name}</span>
  return (
    <Link href={`${GAMEMASTER_PATH}/players/${encodeURIComponent(who.memberId)}`} prefetch={false} className="truncate underline-offset-4 hover:underline">
      {who.name}
    </Link>
  )
}

/** Answers, each with who gave it, its mark, its time, its comment and the table it was given after. `names` writes the game of each one. */
function Answers({ answers, names }: { answers: readonly SurveyAnswer[]; names?: Map<string, string> }) {
  return (
    <ul className="flex flex-col divide-y">
      {answers.map((a, i) => {
        const table = a.table && [a.table.players ? `${a.table.players} players` : null, a.table.ranked ? "ranked" : null, a.table.member ? "member" : "guest"].filter(Boolean).join(", ")
        return (
          <li key={`${a.at}-${i}`} className="flex flex-col gap-1.5 py-3 text-sm first:pt-0 last:pb-0">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                {names && (a.game ? <GameName slug={a.game} names={names} /> : <span>The platform</span>)}
                <VoterName who={a.who} />
                {table && <span className="text-xs text-muted-foreground">{table}</span>}
              </span>
              <span className="flex shrink-0 items-baseline gap-3 tabular-nums">
                <span className="text-xs text-muted-foreground">{WHEN.format(a.at)}</span>
                <span className={cn("font-medium", MOOD_TEXT[a.rating - 1])}>{a.rating} / 5</span>
              </span>
            </div>
            {a.comment && <p className="break-words whitespace-pre-line text-muted-foreground">{a.comment}</p>}
          </li>
        )
      })}
    </ul>
  )
}

/** One game: its mean and its marks on a line, which opens on their spread and on every answer. */
function GameMarks({ score, names }: { score: ReturnType<typeof gameScores>[number]; names: Map<string, string> }) {
  const line = "flex items-center gap-4 py-3 text-sm"
  const head = (
    <>
      <span className="min-w-0 flex-1">
        <GameName slug={score.game} names={names} />
      </span>
      <span className="hidden h-1.5 w-40 gap-0.5 overflow-hidden rounded-full bg-muted sm:flex" aria-hidden="true">
        {score.marks.map((n, i) => n > 0 && <Fill key={i} className={cn("h-full", MOOD_FILL[i])} percent={(n / score.answers) * 100} />)}
      </span>
      <span className="w-24 text-right text-xs text-muted-foreground tabular-nums" title="Answers, of the times the question came up">
        {NUM.format(score.answers)} of {NUM.format(score.asked)}
      </span>
      <span className={cn("w-8 text-right font-medium tabular-nums", score.answers < FEW_ANSWERS && "text-muted-foreground")}>{score.mean === null ? "—" : MEAN.format(score.mean)}</span>
    </>
  )
  if (score.answers === 0)
    return (
      <li className={line}>
        {head}
        <span className="size-4 shrink-0" />
      </li>
    )
  return (
    <li>
      <details className="group">
        <summary className={cn(line, "cursor-pointer list-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden")}>
          {head}
          <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
        </summary>
        <div className="grid gap-6 pt-2 pb-5 md:grid-cols-3">
          <div className="flex flex-col gap-4">
            <Spread score={score} />
            <p className="text-sm text-muted-foreground">
              <span className="text-foreground tabular-nums">{percent(happyOf(score), score.answers)}%</span> gave a 4 or a 5.
            </p>
          </div>
          <div className="md:col-span-2">
            <Answers answers={score.list} />
          </div>
        </div>
      </details>
    </li>
  )
}

/** The mean of a survey, how many answered and how many gave each mark. */
function ScoreCard({ title, description, score }: { title: string; description: string; score: Score }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <Source />
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-heading text-3xl leading-none tabular-nums">
            {score.mean === null ? "—" : MEAN.format(score.mean)}
            <span className="ml-1 text-sm text-muted-foreground">/ 5</span>
          </p>
          <p className="text-right text-xs text-muted-foreground tabular-nums">
            {NUM.format(score.answers)} {score.answers === 1 ? "answer" : "answers"}, asked {NUM.format(score.asked)} {score.asked === 1 ? "time" : "times"}
          </p>
        </div>
        {score.answers === 0 ? (
          <Empty>Nobody answered yet.</Empty>
        ) : (
          <>
            <Spread score={score} />
            <p className="text-sm text-muted-foreground">
              <span className="text-foreground tabular-nums">{percent(happyOf(score), score.answers)}%</span> gave a 4 or a 5.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}

/** What the players answered to the site's surveys, since they began: the marks of the games, the mark of the platform and the latest answers with their comments. */
export function SurveysSection({ surveys, names }: { surveys: Read<SurveyRows>; names: Map<string, string> }) {
  if (surveys === null) return null
  const description = "The marks from 1 to 5 the site asks for now and then, since the surveys began in December 2026, whatever the period. A name is known only for somebody who accepted the cookies."
  if (failed(surveys))
    return (
      <Section title="What players say" description={description}>
        <Unavailable title="PostHog could not be read" detail={surveys.error} />
      </Section>
    )
  const { answers, asked } = surveys
  const games = gameScores(answers, asked)
  return (
    <Section title="What players say" description={description}>
      <div className="grid gap-4 md:grid-cols-2">
        <ScoreCard title="After a game" description="How much did you enjoy this game?" score={surveyScore("session-rating", answers, asked)} />
        <ScoreCard title="The platform" description="Members only: how do you like Play Board Games Online so far?" score={surveyScore("platform", answers, asked)} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Marks by game</CardTitle>
          <CardDescription>Press a game to read all its answers. A mean of fewer than {FEW_ANSWERS} is in grey.</CardDescription>
        </CardHeader>
        <CardContent>
          {games.length === 0 ? (
            <Empty>No game was rated.</Empty>
          ) : (
            <ul className="flex flex-col divide-y">
              {games.map((g) => (
                <GameMarks key={g.game} score={g} names={names} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Latest answers</CardTitle>
          <CardDescription>With the comment when one was written, Paris time</CardDescription>
        </CardHeader>
        <CardContent>{answers.length === 0 ? <Empty>Nobody answered yet.</Empty> : <Answers answers={answers.slice(0, LATEST_ANSWERS)} names={names} />}</CardContent>
      </Card>
    </Section>
  )
}
