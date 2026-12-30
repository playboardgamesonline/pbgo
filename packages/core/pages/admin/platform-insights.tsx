import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { cn } from "@pbgo/ui/utils"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { Fill } from "../../components/admin/motion"
import { Funnel } from "../../components/admin/figures"
import { GameCompareTable } from "../../components/admin/game-compare-table"
import { RecapList } from "../../components/admin/recap-list"
import { compareGames, exploreOf, newMembersOf, type RecapGame, type SearchOf } from "../../lib/game-compare"
import type { Rows } from "../../lib/gamemaster-analytics"
import { duration, type Period, percent } from "../../lib/gamemaster-stats"
import { countryName } from "../../lib/local-hours"
import { FEW_ANSWERS, gameScores, happyOf, type Score, surveyScore } from "../../lib/survey-scores"
import type { EntryPage, FunnelResult, GameSignals, Insights, SurveyRows } from "../../server/posthog"
import { failed, GameName, NUM, Section, Unavailable } from "./platform"

/*
 * The sections of the platform's dashboard that say what tells the games apart and where people stop: the recap of the last day, the
 * games side by side, the funnels, the hours of the Play search, the pages where visits begin and the countries that play. Each draws
 * what `DashboardPage` read, or says that it could not be read.
 */

type Read<T> = T | { error: string } | null

/** The patterns of a game need more than a day to show: the comparison reads this many days, whatever the period. */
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

export function CompareSection({ rows, signals, at, names }: { rows: Rows; signals: Read<GameSignals>; at: number; names: Map<string, string> }) {
  const from = at - COMPARE_DAYS * DAY
  const ph = signals && !failed(signals) ? signals : null
  const games = compareGames(rows.results, ph, ph?.search ?? null, from, at)
  const all = exploreOf(rows.results, from, at)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Compare the games</CardTitle>
        <CardDescription>Last {COMPARE_DAYS} days. Press a column to sort by it; a share of fewer than 10 is in grey.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {signals && failed(signals) && <Unavailable title="PostHog could not be read: no games left early and no searches" detail={signals.error} />}
        {games.length === 0 ? <Empty>No game was played.</Empty> : <GameCompareTable games={games} names={Object.fromEntries(names)} />}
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

/** "Trio" for `/game/trio`, "Trio, an invitation" for `/game/trio/:code`, "Trio (fr)" for `/fr/game/trio`; the address itself for the other pages, "Home" for `/`. */
export function entryLabel(path: string, names: ReadonlyMap<string, string>): string {
  if (path === "/") return "Home"
  const [, lang, slug, code] = /^(?:\/([a-z]{2}))?\/game\/([a-z0-9-]+)(\/:code)?$/.exec(path) ?? []
  if (!slug) return path
  // A game to come is in the catalog and not in the registry: its slug says its name well enough
  const name = names.get(slug) ?? slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
  return `${name}${code ? ", an invitation" : ""}${lang ? ` (${lang})` : ""}`
}

export function EntrySection({ entries, countries, names }: { entries: Read<EntryPage[]>; countries: Insights["countries"] | null; names: Map<string, string> }) {
  if (entries === null) return null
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
                    <TableCell className="text-right tabular-nums">{NUM.format(e.visits)}</TableCell>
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
          <CardContent>
            {countries.length === 0 ? (
              <Empty>No visitor.</Empty>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Country</TableHead>
                    <TableHead className="text-right">On a board</TableHead>
                    <TableHead className="text-right">Visitors</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {countries.map((c) => (
                    <TableRow key={c.label}>
                      <TableCell>{c.label === "Unknown" ? c.label : countryName(c.label)}</TableCell>
                      <TableCell className="text-right tabular-nums">{NUM.format(c.playing)}</TableCell>
                      <TableCell className="text-right text-muted-foreground tabular-nums">{NUM.format(c.people)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

const Share = ({ part, whole }: { part: number; whole: number }) => (
  <TableCell className="text-right tabular-nums" title={`${part} of ${whole}`}>
    {whole ? `${percent(part, whole)}%` : "—"}
  </TableCell>
)

// ---------------------------------------------------------------- The surveys

const MEAN = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const WHEN = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })
/** The colour of each mark, that of its face in the survey of the platform, written out whole for Tailwind. */
const MOOD_FILL = ["bg-mood-1", "bg-mood-2", "bg-mood-3", "bg-mood-4", "bg-mood-5"] as const
const MOOD_TEXT = ["text-mood-1", "text-mood-2", "text-mood-3", "text-mood-4", "text-mood-5"] as const
/** How many of the latest answers are listed. */
const LATEST_ANSWERS = 12

/** The mean of a survey, how many answered and how many gave each mark. */
function ScoreCard({ title, description, score }: { title: string; description: string; score: Score }) {
  const max = Math.max(1, ...score.marks)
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
  const description = "The marks from 1 to 5 the site asks for now and then, since the surveys began in December 2026, whatever the period. An answer does not say who gave it."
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
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Marks by game</CardTitle>
            <CardDescription>A mean of fewer than {FEW_ANSWERS} answers is in grey</CardDescription>
          </CardHeader>
          <CardContent>
            {games.length === 0 ? (
              <Empty>No game was rated.</Empty>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Game</TableHead>
                    <TableHead className="text-right">Mark</TableHead>
                    <TableHead className="text-right">Answers</TableHead>
                    <TableHead className="text-right">Asked</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {games.map((g) => (
                    <TableRow key={g.game}>
                      <TableCell>
                        <GameName slug={g.game} names={names} />
                      </TableCell>
                      <TableCell className={cn("text-right tabular-nums", g.answers < FEW_ANSWERS && "text-muted-foreground")}>{g.mean === null ? "—" : MEAN.format(g.mean)}</TableCell>
                      <TableCell className="text-right tabular-nums">{NUM.format(g.answers)}</TableCell>
                      <TableCell className="text-right text-muted-foreground tabular-nums">{NUM.format(g.asked)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Latest answers</CardTitle>
            <CardDescription>With the comment when one was written, Paris time</CardDescription>
          </CardHeader>
          <CardContent>
            {answers.length === 0 ? (
              <Empty>Nobody answered yet.</Empty>
            ) : (
              <ul className="flex flex-col divide-y">
                {answers.slice(0, LATEST_ANSWERS).map((a, i) => (
                  <li key={`${a.at}-${i}`} className="flex flex-col gap-1.5 py-3 text-sm first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      {a.game ? <GameName slug={a.game} names={names} /> : <span>The platform</span>}
                      <span className="flex shrink-0 items-baseline gap-3 tabular-nums">
                        <span className="text-xs text-muted-foreground">{WHEN.format(a.at)}</span>
                        <span className={cn("font-medium", MOOD_TEXT[a.rating - 1])}>{a.rating} / 5</span>
                      </span>
                    </div>
                    {a.comment && <p className="break-words whitespace-pre-line text-muted-foreground">{a.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </Section>
  )
}
