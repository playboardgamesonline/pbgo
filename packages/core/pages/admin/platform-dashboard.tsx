import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { InformationCircleIcon } from "@hugeicons/core-free-icons"
import { Badge } from "@pbgo/ui/platform/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { cn } from "@pbgo/ui/utils"
import { ActivityChart, ColumnChart, Sparkline } from "../../components/admin/charts"
import { CountUp, Fill, type FigureFormat, PeriodContent, PeriodPicker, PeriodScope, Rise } from "../../components/admin/motion"
import { BarList, Delta, RetentionTable, WeekHeatmap } from "../../components/admin/figures"
import { LiveRefresh } from "../../components/admin/live-refresh"
import { adminHref, GAMEMASTER_PATH } from "../../lib/admin-nav"
import type { GameEntry } from "../../lib/binding"
import {
  activityOf,
  bucketsOf,
  change,
  cohortsOf,
  type Cohort,
  type GameRow,
  gamesOf,
  heatmapOf,
  loyaltyOf,
  type Overview,
  overviewOf,
  type Rows,
  tableSizesOf,
  WEEKDAY_LABELS,
} from "../../lib/gamemaster-analytics"
import { duration, type Period, PERIODS, percent } from "../../lib/gamemaster-stats"
import { type Inbox, loadInbox, loadNow, type Now } from "../../server/dashboard"
import { headlineOf, type RecapGame } from "../../lib/game-compare"
import { loadRecap, loadRows } from "../../server/dashboard-rows"
import { type EntryPage, type FunnelResult, type GameSignals, type Insights, loadEntryPages, loadFunnels, loadGameSignals, loadInsights, loadLiveVisitors, loadLocalPlay, loadPostHogPeriod, loadSurveys, loadTableRuns, posthogConfigured, type PostHogPeriod, type SurveyRows, type TableRunRows } from "../../server/posthog"
import { finishRate, replayUrl, runsByGame, runsOf, runTotals } from "../../lib/table-runs"
import { type RunRow, TableRunsList } from "../../components/admin/table-runs-list"
import { countryHoursOf, type CountryHours, localHeatmapOf, type LocalRow, peakLabel } from "../../lib/local-hours"
import { COMPARE_DAYS, CompareSection, EntrySection, FunnelsSection, RecapSection, SearchHours, SurveysSection } from "./platform-insights"
import { failed, GameName, InboxSection, NUM, PlatformFrame, POSTHOG_MISSING, Section, settle, Unavailable } from "./platform"

/*
 * `/gamemaster`, the dashboard of the whole platform: what happens now, the key figures of a rolling period beside the period before
 * it, the activity over the period, every game, when and how people play, who comes back, where they come from and what they do, how
 * fast the site is, and what needs a look. The database says what was played (the owner's tests left out); PostHog says who came and
 * what they did. `DashboardView` draws what `DashboardPage` read, so that it can be drawn from any data.
 */

/** How often the dashboard asks the server again while it is in view: PostHog's answers are kept five minutes, the database is read each time. */
const DASHBOARD_EVERY_MS = 30_000

const HOUR = 3600_000
const DAY = 24 * HOUR

const hoursText = (h: number) => (h < 10 ? h.toLocaleString("en-GB", { maximumFractionDigits: 1 }) : NUM.format(Math.round(h)))

export type DashboardData = {
  at: string
  period: Period
  names: Record<string, string>
  rows: Rows | { error: string }
  now: Now | { error: string }
  liveVisitors: number | { error: string } | null
  insights: Insights | { error: string } | null
  pages: PostHogPeriod | { error: string } | null
  inbox: Inbox | { error: string }
  /** The people at a board in each hour of 30 days, with their time zone (PostHog): the hours of play in each player's own time */
  localPlay?: LocalRow[] | { error: string } | null
  /** The games that began, how they ended and the sessions seen on their boards (PostHog) */
  runs?: TableRunRows | { error: string } | null
  /** The games that ended in the last 24 hours, whatever the period */
  recap: RecapGame[] | { error: string }
  /** The tables that began and the searches of each game over 30 days, whatever the period (PostHog) */
  signals: GameSignals | { error: string } | null
  funnels: FunnelResult[] | { error: string } | null
  entries: EntryPage[] | { error: string } | null
  /** The answers to the surveys of the site since they began, whatever the period (PostHog) */
  surveys: SurveyRows | { error: string } | null
}

/** `/gamemaster`: reads every source, each on its own (a source that fails is said in its place), then draws the dashboard. */
export async function DashboardPage({ games, period }: { games: readonly GameEntry[]; period: Period }) {
  const at = new Date()
  const connected = posthogConfigured()
  const hourly = period.hours <= 24
  const buckets = bucketsOf(period, at.getTime()).length
  const [rows, now, liveVisitors, insights, pages, inbox, localPlay, runs, recap, signals, funnels, entries, surveys] = await Promise.all([
    settle(() => loadRows(at)),
    settle(() => loadNow(at)),
    connected ? settle(loadLiveVisitors) : null,
    connected ? settle(() => loadInsights(period.hours, hourly ? 3600 : 86400, buckets)) : null,
    connected
      ? settle(() =>
          loadPostHogPeriod(
            period.hours,
            games.map((g) => g.slug),
            30,
          ),
        )
      : null,
    settle(() => loadInbox(at)),
    connected ? settle(loadLocalPlay) : null,
    connected ? settle(() => loadTableRuns(period.hours)) : null,
    settle(() => loadRecap(at)),
    connected ? settle(() => loadGameSignals(COMPARE_DAYS)) : null,
    connected ? settle(() => loadFunnels(period.hours)) : null,
    connected ? settle(() => loadEntryPages(period.hours)) : null,
    connected ? settle(loadSurveys) : null,
  ])
  const data: DashboardData = { at: at.toISOString(), period, names: Object.fromEntries(games.map((g) => [g.slug, g.name])), rows, now, liveVisitors, insights, pages, inbox, localPlay, runs, recap, signals, funnels, entries, surveys }
  return (
    <PlatformFrame games={games} page="dashboard" actions={<LiveRefresh at={data.at} everyMs={DASHBOARD_EVERY_MS} />}>
      <DashboardView data={data} posthog={connected} />
    </PlatformFrame>
  )
}

export function DashboardView({ data, posthog }: { data: DashboardData; posthog: boolean }) {
  const { period } = data
  const at = Date.parse(data.at)
  const names = new Map(Object.entries(data.names))
  const ph = data.insights && !failed(data.insights) ? data.insights : null
  const phReason = data.insights === null ? "PostHog is not connected." : failed(data.insights) ? data.insights.error : ""
  return (
    <PeriodScope>
      <div className="flex flex-col gap-8">
        {!posthog && <Unavailable title="PostHog is not connected" detail={POSTHOG_MISSING} />}
        <Rise>
          <NowStrip now={data.now} visitors={data.liveVisitors} />
        </Rise>
        <RecapSection recap={data.recap} names={names} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg" title={`A rolling window that ends now, each figure against the ${period.label} before it. Your own accounts are left out.`}>
            {period.long}
          </h2>
          <PeriodPicker current={period.key} options={PERIODS.map((p) => ({ key: p.key, label: p.label, href: p.key === "24h" ? GAMEMASTER_PATH : `${GAMEMASTER_PATH}?period=${p.key}` }))} />
        </div>
        <PeriodContent className="flex flex-col gap-8">
          {failed(data.rows) ? (
            <Unavailable title="The database could not be read" detail={data.rows.error} />
          ) : (
            <PeriodSections rows={data.rows} at={at} period={period} names={names} ph={ph} phReason={phReason} pages={data.pages && !failed(data.pages) ? data.pages : null} now={failed(data.now) ? null : data.now} localPlay={data.localPlay && !failed(data.localPlay) ? data.localPlay : null} signals={data.signals} />
          )}
          <FunnelsSection funnels={data.funnels} rows={failed(data.rows) ? null : data.rows} at={at} period={period} />
          <RunsSection runs={data.runs ?? null} at={at} period={period} names={names} />
          <SurveysSection surveys={data.surveys} names={names} />
          <AudienceSection ph={ph} wanted={data.pages && !failed(data.pages) ? data.pages.wanted : []} names={names} entries={data.entries} hours={data.signals && !failed(data.signals) ? data.signals.hours : null} />
          <Section title="Needs a look">
            <InboxSection inbox={data.inbox} ph={data.pages} names={names} />
          </Section>
        </PeriodContent>
      </div>
    </PeriodScope>
  )
}

// ---------------------------------------------------------------- Now

function NowStrip({ now, visitors }: { now: Now | { error: string }; visitors: number | { error: string } | null }) {
  if (failed(now)) return <Unavailable title="The database could not be read" detail={now.error} />
  const games = Object.values(now.games).filter((g) => g.playing > 0).length
  const items = [
    { label: "Players online", value: now.online, hint: "Members on the site, players at a table" },
    { label: "Visitors now", value: visitors === null || failed(visitors) ? null : visitors, hint: visitors === null ? "PostHog is not connected" : failed(visitors) ? visitors.error : "An event in the last 5 minutes" },
    { label: "Games in progress", value: now.playing, hint: now.playing ? `${games === 1 ? "1 game" : `${games} games`} being played` : "Nobody is playing" },
    { label: "Lobbies waiting", value: now.lobbies, hint: "Someone sits at them" },
  ]
  return (
    <Card className="py-0">
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {items.map((item, i) => (
          <div key={item.label} className={cn("flex flex-col gap-1 px-6 py-5", i % 2 === 1 && "border-l", i >= 2 && "border-t lg:border-t-0", i === 2 && "lg:border-l")}>
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              {i === 0 && (
                <span className="relative flex size-2" aria-hidden="true">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-2 rounded-full bg-success" />
                </span>
              )}
              {item.label}
            </span>
            <span className="font-heading text-3xl leading-none tabular-nums">{item.value === null || item.value === undefined ? "—" : <CountUp value={item.value} />}</span>
            <span className="truncate text-xs text-muted-foreground">{item.hint}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------- The period

function Kpi({ label, value, format = "number", delta, previous, series, hint, invert, source }: { label: string; value: number | null; format?: FigureFormat; delta: number | null; previous?: number; series?: number[]; hint?: string; invert?: boolean; source?: string }) {
  return (
    <Card className="gap-3 pb-0">
      <CardHeader>
        <CardDescription className="flex items-center justify-between gap-2">
          <span title={hint}>{label}</span>
          {source && <span className="text-xs">{source}</span>}
        </CardDescription>
        <div className="flex items-baseline gap-2.5">
          <CardTitle className="text-3xl leading-none tabular-nums">{value === null ? "—" : <CountUp value={value} format={format} />}</CardTitle>
          <Delta value={delta} previous={previous} invert={invert} />
        </div>
      </CardHeader>
      {series ? <Sparkline data={series} className="h-12" /> : <div className="h-12" />}
    </Card>
  )
}

function KpiGrid({ o, ph, phReason }: { o: Overview; ph: Insights | null; phReason: string }) {
  const meanNow = o.meanDurationS.value
  const meanBefore = o.meanDurationS.previous
  const completion = percent(o.gamesFinished.value, o.gamesStarted.value)
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Kpi
        label="Visitors"
        source="PostHog"
        value={ph ? ph.visitors.value : null}
        delta={ph ? change(ph.visitors.value, ph.visitors.previous) : 0}
        previous={ph?.visitors.previous}
        series={ph?.visitors.series}
        hint={ph ? `${NUM.format(ph.pageviews.value)} page views` : phReason}
      />
      <Kpi label="New members" value={o.newMembers.value} delta={change(o.newMembers.value, o.newMembers.previous)} previous={o.newMembers.previous} series={o.newMembers.series} hint="Accounts made in the period" />
      <Kpi
        label="Games played"
        value={o.gamesFinished.value}
        delta={change(o.gamesFinished.value, o.gamesFinished.previous)}
        previous={o.gamesFinished.previous}
        series={o.gamesFinished.series}
        hint={completion === null ? "Games played to the end" : `Played to the end: ${Math.min(100, completion)}% of the ${NUM.format(o.gamesStarted.value)} tables that began and are still kept`}
      />
      <Kpi label="Players" value={o.players.value} delta={change(o.players.value, o.players.previous)} previous={o.players.previous} series={o.players.series} hint="Different people in the games played: a member by their account, a guest by their nickname" />
      <Kpi
        label="Hours played"
        value={o.playerHours.value}
        format="hours"
        delta={change(Math.round(o.playerHours.value * 10), Math.round(o.playerHours.previous * 10))}
        previous={o.playerHours.previous}
        series={o.playerHours.series}
        hint="Each game's length times its players"
      />
      <Kpi
        label="Mean game length"
        value={meanNow === null ? null : meanNow / 60}
        format="minutes"
        delta={meanNow !== null && meanBefore !== null ? change(Math.round(meanNow), Math.round(meanBefore)) : meanNow === null ? 0 : null}
        previous={meanBefore === null ? 0 : undefined}
        hint="From the first move to the end"
      />
    </div>
  )
}

function PeriodSections({ rows, at, period, names, ph, phReason, pages, now, localPlay, signals }: { rows: Rows; at: number; period: Period; names: Map<string, string>; ph: Insights | null; phReason: string; pages: PostHogPeriod | null; now: Now | null; localPlay: LocalRow[] | null; signals: DashboardData["signals"] }) {
  const hourly = period.hours <= 24
  const span = period.hours * HOUR
  const o = overviewOf(rows, period, at)
  const activity = activityOf(rows, period, at)
  const games = gamesOf(rows, period, at)
  const total = (list: number[]) => list.reduce((a, b) => a + b, 0)
  const metrics = [
    ...(ph ? [{ key: "visitors", label: "Visitors", total: NUM.format(ph.visitors.value), values: ph.visitors.series }] : []),
    { key: "players", label: "Players", total: NUM.format(o.players.value), values: activity.map((p) => p.players) },
    { key: "games", label: "Games played", total: NUM.format(total(activity.map((p) => p.games))), values: activity.map((p) => p.games) },
    { key: "signups", label: "New members", total: NUM.format(total(activity.map((p) => p.signups))), values: activity.map((p) => p.signups) },
  ]
  // The patterns of play need more than a day to show: they read the last 30 days whatever the period
  const month = { from: at - 30 * DAY, to: at }
  // Each player's own local time where PostHog places them; else the games of the database in Paris time
  const local = localPlay && localPlay.some((r) => r.tz) ? localPlay : null
  const heat = local ? localHeatmapOf(local) : heatmapOf(rows.results, month.from, month.to)
  const countries = local ? countryHoursOf(local, 6) : []
  const sizes = tableSizesOf(rows.results, at - span, at)
  const loyalty = loyaltyOf(rows.results, month.from, month.to)
  const cohorts = cohortsOf(rows, 8, at)
  const headline = headlineOf(o, ph?.visitors ?? null, period.label)
  return (
    <>
      {headline && <p className="text-sm text-muted-foreground">{headline}</p>}
      <KpiGrid o={o} ph={ph} phReason={phReason} />
      <Card className="gap-0 overflow-hidden py-0">
        <ActivityChart times={activity.map((p) => p.at)} hourly={hourly} metrics={metrics} />
      </Card>
      <GamesCard games={games} names={names} now={now} pages={pages} period={period} />
      <CompareSection rows={rows} signals={signals} at={at} names={names} />
      <Card>
        <CardHeader>
          <CardTitle>When people play</CardTitle>
          <CardDescription>{local ? "Players at a table at each hour of the week, in their own local time (from where they connect), last 30 days" : "Games begun at each hour of the week, Paris time, last 30 days"}</CardDescription>
          {local && (
            <CardAction>
              <span className="text-xs text-muted-foreground">PostHog</span>
            </CardAction>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <WeekHeatmap cells={heat} days={WEEKDAY_LABELS} unit={local ? "player" : "game"} />
          {countries.length > 0 && <CountryHoursList countries={countries} />}
        </CardContent>
      </Card>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Members coming back</CardTitle>
            <CardDescription>Of the members who signed up each week, the share who finished a game in each week after</CardDescription>
          </CardHeader>
          <CardContent>
            <CohortSummary cohorts={cohorts} />
            <RetentionTable cohorts={cohorts} />
          </CardContent>
        </Card>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
          <Card>
            <CardHeader>
              <CardTitle>Players at a table</CardTitle>
              <CardDescription>Games played in the period, by number of players</CardDescription>
            </CardHeader>
            <CardContent>{sizes.length ? <ColumnChart className="h-32" unit="games" data={sizes.map((s) => ({ label: `${s.players}`, value: s.games }))} /> : <Empty>No game was played.</Empty>}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Games per member</CardTitle>
              <CardDescription>Members who played in the last 30 days, by how many games they finished</CardDescription>
            </CardHeader>
            <CardContent>
              {loyalty.some((l) => l.members) ? <ColumnChart className="h-32" unit="members" data={loyalty.map((l) => ({ label: l.label, value: l.members }))} /> : <Empty>No member played.</Empty>}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>
}

function CohortSummary({ cohorts }: { cohorts: Cohort[] }) {
  // The members of the weeks that have a week after them, and how many of them played again after their first week
  const done = cohorts.slice(0, -1)
  const size = done.reduce((n, c) => n + c.size, 0)
  const back = done.reduce((n, c) => n + Math.round(Math.max(0, ...c.weeks.slice(1).map((w) => w ?? 0)) * c.size), 0)
  if (!size) return null
  return (
    <p className="mb-4 text-sm text-muted-foreground">
      <span className="text-foreground tabular-nums">{percent(back, size)}%</span> of the {NUM.format(size)} members of the earlier weeks played again in a later week (at least, the best week of each).
    </p>
  )
}

function GamesCard({ games, names, now, pages, period, className }: { games: GameRow[]; names: Map<string, string>; now: Now | null; pages: PostHogPeriod | null; period: Period; className?: string }) {
  const views = new Map(pages?.gamePages.map((g) => [g.game, g.views]) ?? [])
  const abandoned = (slug: string) => pages?.games[slug]?.abandoned ?? null
  const max = Math.max(1, ...games.map((g) => g.finished))
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Games</CardTitle>
        <CardDescription>{period.long}, the most played first</CardDescription>
      </CardHeader>
      <CardContent>
        {games.length === 0 ? (
          <Empty>No game was played or begun.</Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Game</TableHead>
                <TableHead>Played</TableHead>
                <TableHead className="hidden w-28 md:table-cell">Trend</TableHead>
                <TableHead className="text-right" title="Every seat of every game played: somebody who played three games counts three times">Seats</TableHead>
                <TableHead className="text-right">Hours</TableHead>
                <TableHead className="text-right">Mean length</TableHead>
                <TableHead className="hidden text-right lg:table-cell">Abandoned</TableHead>
                <TableHead className="hidden text-right lg:table-cell">Page views</TableHead>
                <TableHead className="text-right">Now</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {games.map((g) => {
                const live = now?.games[g.game]
                const left = abandoned(g.game)
                return (
                  <TableRow key={g.game}>
                    <TableCell>
                      <Link href={adminHref(g.game, "monitoring/games")} prefetch={false} className="underline-offset-4 hover:underline">
                        <GameName slug={g.game} names={names} />
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-28 items-center gap-2">
                        <span className="w-6 text-right tabular-nums">{NUM.format(g.finished)}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <Fill className="h-full rounded-full bg-primary" percent={(g.finished / max) * 100} />
                        </span>
                        <Delta value={change(g.finished, g.previous)} previous={g.previous} />
                      </div>
                    </TableCell>
                    <TableCell className="hidden py-0 md:table-cell">{g.finished ? <Sparkline data={g.series} className="h-8 w-28" /> : null}</TableCell>
                    <TableCell className="text-right tabular-nums" title={g.meanPlayers === null ? undefined : `${g.meanPlayers.toLocaleString("en-GB", { maximumFractionDigits: 1 })} at a table on average`}>
                      {NUM.format(g.seats)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{hoursText(g.playerHours)}</TableCell>
                    <TableCell className="text-right tabular-nums">{duration(g.meanDurationS)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">{left === null ? "—" : NUM.format(left)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">{views.has(g.game) ? NUM.format(views.get(g.game)!) : "—"}</TableCell>
                    <TableCell className="text-right">
                      {live && (live.playing || live.lobbies) ? (
                        <Badge variant="secondary" className="tabular-nums">
                          {live.playing ? `${live.playing} playing` : `${live.lobbies} waiting`}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------- Games that began

/**
 * Every game that began in the period and how it ended: played to the end, or left before it, with the replays of the players seen at
 * each (`lib/table-runs.ts`). The share played to the end is of the games that ended one way or the other: a game being played counts
 * in neither.
 */
function RunsSection({ runs, at, period, names }: { runs: TableRunRows | { error: string } | null; at: number; period: Period; names: Map<string, string> }) {
  const description = "Played to the end, or left before it: who was at each game and their replays, from PostHog"
  if (runs === null) return null
  if (failed(runs))
    return (
      <Section title="Games that began" description={description}>
        <Unavailable title="PostHog could not be read" detail={runs.error} />
      </Section>
    )
  const now = Math.floor(at / 1000)
  const span = period.hours * 3600
  const all = runsOf(runs.starts, runs.finishes, runs.sessions, now)
  const totals = runTotals(all, now - span, now + 1)
  const before = runTotals(all, now - 2 * span, now - span)
  const rate = finishRate(totals)
  const rateBefore = finishRate(before)
  const byGame = runsByGame(all, now - span, now + 1)
  const rows: RunRow[] = all
    .filter((r) => r.at >= now - span)
    .map((r) => ({
      key: `${r.at}-${r.game}`,
      at: r.at,
      game: r.game,
      players: r.players,
      state: r.state,
      lastedS: r.lastedS,
      seen: r.seen.map((p) => ({ session: p.session, name: p.name, replay: p.replayAt === null ? null : replayUrl(runs.replays.host, runs.replays.project, p.session, p.replayAt) })),
    }))
  const figures = [
    { label: "Began", value: NUM.format(totals.started), hint: before.started ? `${NUM.format(before.started)} in the ${period.label} before` : undefined },
    {
      label: "Played to the end",
      value: rate === null ? "—" : `${rate}%`,
      hint: `${NUM.format(totals.finished)} finished${rateBefore === null ? "" : `, ${rateBefore}% in the ${period.label} before`}`,
    },
    { label: "Left before the end", value: NUM.format(totals.abandoned), hint: "Nobody finished them" },
    { label: "Being played", value: NUM.format(totals.playing), hint: "Seen on their board in the last 15 minutes" },
  ]
  return (
    <Section title="Games that began" description={description}>
      <Card className="py-0">
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {figures.map((f, i) => (
            <div key={f.label} className={cn("flex flex-col gap-1 px-6 py-5", i % 2 === 1 && "border-l", i >= 2 && "border-t lg:border-t-0", i === 2 && "lg:border-l")}>
              <span className="text-sm text-muted-foreground">{f.label}</span>
              <span className="font-heading text-3xl leading-none tabular-nums">{f.value}</span>
              <span className="truncate text-xs text-muted-foreground">{f.hint ?? "\u00a0"}</span>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Played to the end, by game</CardTitle>
            <CardDescription>Of the games that began in the period</CardDescription>
          </CardHeader>
          <CardContent>
            {byGame.length === 0 ? (
              <Empty>No game began.</Empty>
            ) : (
              <ul className="flex flex-col gap-3 text-sm">
                {byGame.map((g) => (
                  <li key={g.game} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <GameName slug={g.game} names={names} />
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {NUM.format(g.finished)} of {NUM.format(g.started)}
                        <span className="ml-2 inline-block w-9 text-right text-foreground">{g.rate === null ? "—" : `${g.rate}%`}</span>
                      </span>
                    </div>
                    <span className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${g.finished} finished, ${g.abandoned} left of ${g.started}`}>
                      {g.finished > 0 && <Fill className="h-full bg-success" percent={(g.finished / g.started) * 100} />}
                      {g.abandoned > 0 && <Fill className="h-full bg-destructive" percent={(g.abandoned / g.started) * 100} />}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Each game and its replays</CardTitle>
            <CardDescription>The players are the sessions on the game&rsquo;s board when it began: a guess by game and time. A name without a button was not recorded.</CardDescription>
            <CardAction>
              <span className="text-xs text-muted-foreground">PostHog</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <TableRunsList runs={rows} names={Object.fromEntries(names)} />
          </CardContent>
        </Card>
      </div>
    </Section>
  )
}

// ---------------------------------------------------------------- Audience

const VITALS = [
  { key: "lcp", label: "Largest paint (LCP)", good: 2500, poor: 4000, unit: "ms" },
  { key: "inp", label: "Response to input (INP)", good: 200, poor: 500, unit: "ms" },
  { key: "cls", label: "Layout shift (CLS)", good: 0.1, poor: 0.25, unit: "" },
  { key: "fcp", label: "First paint (FCP)", good: 1800, poor: 3000, unit: "ms" },
] as const

function AudienceSection({ ph, wanted, names, entries, hours }: { entries: DashboardData["entries"]; hours: GameSignals["hours"] | null; ph: Insights | null; wanted: PostHogPeriod["wanted"]; names: Map<string, string> }) {
  if (!ph) return null
  const s = ph.search
  const outcomes = [
    { key: "matched", label: "Found a table", value: s.matched, tone: "bg-success" },
    { key: "cancelled", label: "Stopped looking", value: s.cancelled, tone: "bg-chart-2" },
    { key: "left", label: "Left the page", value: s.left, tone: "bg-destructive" },
  ]
  const ended = outcomes.reduce((n, o) => n + o.value, 0)
  const actions = [
    { key: "chat_message_sent", label: "Chat messages" },
    { key: "rematch_started", label: "Rematches" },
    { key: "invite_link_copied", label: "Invite links copied" },
    { key: "rules_opened", label: "Rules opened" },
    { key: "friend_request_sent", label: "Friend requests" },
    { key: "profile_viewed", label: "Profiles viewed" },
    { key: "takeover_completed", label: "Seats taken over" },
  ]
  return (
    <>
      <Section title="Audience" description="Where people come from, what they do and how fast the site is for them, from PostHog">
        <EntrySection entries={entries} countries={ph.countries} names={names} />
        <div className="grid gap-4 md:grid-cols-3">
          <ListCard title="Where they come from" description="The site that sent each visitor the first time" rows={ph.sources.map((r) => ({ key: r.label, label: r.label, value: r.people }))} empty="No visitor." />
          <ListCard title="Devices" description="Visitors by kind of device" rows={ph.devices.map((r) => ({ key: r.label, label: r.label, value: r.people }))} empty="No visitor." />
          <ListCard title="Games they want next" description="Asks for a game that is not playable yet" rows={wanted.slice(0, 8).map((w) => ({ key: w.game, label: names.get(w.game) ?? w.game, value: w.count }))} empty="Nobody asked for a game to come." />
        </div>
      </Section>
      {hours && <SearchHours hours={hours} />}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>The Play search</CardTitle>
            <CardDescription>How the searches of the period ended</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <p className="font-heading text-3xl leading-none tabular-nums">{NUM.format(s.started)}</p>
                <p className="mt-1 text-xs text-muted-foreground">searches</p>
              </div>
              <div className="text-right">
                <p className="font-heading text-3xl leading-none tabular-nums">{duration(s.medianWaitS)}</p>
                <p className="mt-1 text-xs text-muted-foreground">median wait to a table</p>
              </div>
            </div>
            {s.medianGiveUpS !== null && <p className="text-sm text-muted-foreground">Half of those who gave up did so in under {duration(s.medianGiveUpS)}.</p>}
            {ended > 0 ? (
              <>
                <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="How the searches ended">
                  {outcomes
                    .filter((o) => o.value)
                    .map((o) => (
                      <Fill key={o.key} className={cn("h-full", o.tone)} percent={(o.value / ended) * 100} />
                    ))}
                </div>
                <ul className="flex flex-col gap-2 text-sm">
                  {outcomes.map((o) => (
                    <li key={o.key} className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <span className={cn("size-2 rounded-[2px]", o.tone)} aria-hidden="true" />
                        {o.label}
                      </span>
                      <span className="tabular-nums">
                        {NUM.format(o.value)} <span className="ml-1 inline-block w-9 text-right text-xs text-muted-foreground">{percent(o.value, ended)}%</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No search ended in the period.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>At the tables</CardTitle>
            <CardDescription>What people did in the period</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              {actions.map((a) => (
                <div key={a.key} className="flex flex-col gap-0.5">
                  <dt className="text-xs text-muted-foreground">{a.label}</dt>
                  <dd className="font-heading text-xl leading-none tabular-nums">{NUM.format(ph.actions[a.key] ?? 0)}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Speed of the site</CardTitle>
            <CardDescription>Web Vitals, 75th percentile of {NUM.format(ph.vitals.samples)} measures</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col divide-y">
            {VITALS.map((v) => {
              const value = ph.vitals[v.key]
              const state = value === null ? null : value <= v.good ? "Good" : value <= v.poor ? "Needs work" : "Poor"
              return (
                <div key={v.key} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                  <span>{v.label}</span>
                  <span className="flex items-center gap-2.5 tabular-nums">
                    {value === null ? "—" : v.unit === "ms" ? `${NUM.format(Math.round(value))} ms` : value.toFixed(2)}
                    {state && (
                      <Badge variant={state === "Good" ? "secondary" : state === "Poor" ? "destructive" : "outline"} className="w-20 justify-center">
                        {state}
                      </Badge>
                    )}
                  </span>
                </div>
              )
            })}
            <p className="flex items-center gap-1.5 pt-3 text-xs text-muted-foreground">
              <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={1.5} className="size-3.5" aria-hidden="true" />
              Google&rsquo;s thresholds: good under 2.5 s, 200 ms and 0.1.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

function ListCard({ title, description, rows, empty }: { title: string; description: string; rows: { key: string; label: React.ReactNode; value: number }[]; empty: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <BarList rows={rows} empty={empty} />
      </CardContent>
    </Card>
  )
}


/** The countries the players are in, each with its hours of play in its own time (a bar for each hour) and its busiest three hours. */
function CountryHoursList({ countries }: { countries: CountryHours[] }) {
  return (
    <ul className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
      {countries.map((c) => {
        const max = Math.max(1, ...c.hours)
        return (
          <li key={c.country || "unknown"} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate">{c.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums" title={c.tz ?? undefined}>
                {c.peak === null ? "—" : `Busiest ${peakLabel(c.peak)}`}
              </span>
            </div>
            <div className="flex h-6 items-end gap-px" aria-label={`${c.name}: players at each local hour`}>
              {c.hours.map((n, h) => (
                <span
                  key={h}
                  title={`${String(h).padStart(2, "0")}:00 local · ${NUM.format(n)}`}
                  className={n === 0 ? "h-px flex-1 bg-muted" : "flex-1 rounded-t-sm bg-primary"}
                  style={n ? { height: `${Math.max(8, (n / max) * 100)}%` } : undefined}
                />
              ))}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
