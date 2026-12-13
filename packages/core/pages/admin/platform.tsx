import { profilePath } from "@pbgo/accounts"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Alert, AlertDescription, AlertTitle } from "@pbgo/ui/platform/alert"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { AdminShell, PageHeader } from "../../components/admin/admin-shell"
import { BarChart, dayLabel } from "../../components/admin/bar-chart"
import { GameMark } from "../../components/admin/game-switcher"
import { LiveRefresh } from "../../components/admin/live-refresh"
import { adminHref, GAMEMASTER_PATH, LOGIN_PATH, platformItem } from "../../lib/admin-nav"
import type { GameEntry } from "../../lib/binding"
import { duration, type Period, PERIODS, percent } from "../../lib/gamemaster-stats"
import { sanityConfigured } from "../../sanity/client"
import { sanityWritable, writeTokenName } from "../../sanity/write-client"
import { adminConfigured, isAdmin } from "../../server/admin"
import {
  type Inbox,
  loadFeedbackAndBugs,
  loadInbox,
  loadNow,
  loadPeriod,
  loadPlayers,
  loadTrend,
  newFeedbackCount,
  type Now,
  type Period as DbPeriod,
  STUCK_MS,
  type Trend,
} from "../../server/dashboard"
import { loadLiveVisitors, loadPostHogPeriod, posthogConfigured, type PostHogPeriod } from "../../server/posthog"
import { loadWebAnalytics } from "../../server/vercel"
import { since } from "./live"
import { switcherGames } from "./games"

/*
 * The platform's own pages of the gamemaster: the Dashboard (`/gamemaster`), Feedback & bugs, Players and Health, every game
 * together. Read on each request; the dashboard draws itself again every half minute while it is in view.
 */

const NUM = new Intl.NumberFormat("en-GB")
const DATE_TIME = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })
const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" })

/** How often the dashboard asks the server again while it is in view: PostHog's answers are kept five minutes, the database is read each time. */
const DASHBOARD_EVERY_MS = 30_000

/** A whole figure, or a dash when it could not be read. */
const fig = (n: number | null | undefined) => (n === null || n === undefined ? "—" : NUM.format(n))

/** Signs in first, then draws the page in the platform's sidebar. */
async function PlatformFrame({ games, page, actions, children }: { games: readonly GameEntry[]; page: string; actions?: React.ReactNode; children: React.ReactNode }) {
  const item = platformItem(page)!
  if (!(await isAdmin())) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(item.href ?? GAMEMASTER_PATH)}`)
  const feedback = await newFeedbackCount().catch(() => null)
  return (
    <AdminShell games={switcherGames(games)} game={null} platformCounts={{ feedback }}>
      <PageHeader title={item.label} description={item.description} actions={actions} />
      {children}
    </AdminShell>
  )
}

/** Reads one source; its failure is shown in its place, never the page's. */
async function settle<T>(load: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await load()
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
}

const failed = <T,>(value: T | { error: string }): value is { error: string } => typeof value === "object" && value !== null && "error" in value

function Stat({ label, value, hint, source }: { label: string; value: string; hint?: React.ReactNode; source?: "PostHog" }) {
  return (
    <Card className="gap-1">
      <CardHeader>
        <CardDescription className="flex items-center justify-between gap-2">
          {label}
          {source && <span className="text-xs">{source}</span>}
        </CardDescription>
        <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      {hint && <CardContent className="text-sm text-muted-foreground">{hint}</CardContent>}
    </Card>
  )
}

function Section({ title, description, actions, children }: { title: string; description?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

function Unavailable({ title, detail }: { title: string; detail: string }) {
  return (
    <Alert>
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{detail}</AlertDescription>
    </Alert>
  )
}

const POSTHOG_MISSING =
  "Add POSTHOG_PERSONAL_API_KEY (a personal API key of PostHog with the query:read scope) and POSTHOG_PROJECT_ID to the vault, then run pnpm setup-env: visitors, pages, searches and the errors of the browser come from PostHog."

function GameName({ slug, names }: { slug: string; names: Map<string, string> }) {
  const name = names.get(slug) ?? slug
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <GameMark game={{ name }} />
      <span className="truncate">{name}</span>
    </span>
  )
}

function Ranking({ rows, unit, empty }: { rows: { key: string; label: React.ReactNode; value: number; detail?: string }[]; unit: string; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <div className="flex flex-col gap-1">
      {rows.map((r) => (
        <div key={r.key} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2 py-1.5 text-sm" title={`${NUM.format(r.value)} ${unit}${r.detail ? ` · ${r.detail}` : ""}`}>
          <div className="absolute inset-y-0 left-0 rounded-md bg-muted" style={{ width: `${(r.value / max) * 100}%` }} />
          <span className="relative min-w-0 truncate">{r.label}</span>
          <span className="relative shrink-0 tabular-nums">
            {NUM.format(r.value)}
            {r.detail && <span className="ml-2 text-muted-foreground">{r.detail}</span>}
          </span>
        </div>
      ))}
    </div>
  )
}

function PeriodPicker({ period }: { period: Period }) {
  return (
    <div className="flex gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Period">
      {PERIODS.map((p) => (
        <Button key={p.key} asChild size="sm" variant={p.key === period.key ? "secondary" : "ghost"}>
          <Link href={p.key === "24h" ? GAMEMASTER_PATH : `${GAMEMASTER_PATH}?period=${p.key}`} aria-current={p.key === period.key ? "page" : undefined} scroll={false}>
            {p.label}
          </Link>
        </Button>
      ))}
    </div>
  )
}

/* ---------- Dashboard ---------- */

function NowSection({ now, visitors }: { now: Now | { error: string }; visitors: number | { error: string } | null }) {
  if (failed(now)) return <Unavailable title="The database could not be read" detail={now.error} />
  const games = Object.values(now.games).filter((g) => g.playing > 0).length
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Stat label="Players online" value={fig(now.online)} hint="Members on the site and players at a table, last 2 minutes" />
      <Stat
        label="Visitors now"
        source="PostHog"
        value={visitors === null || failed(visitors) ? "—" : NUM.format(visitors)}
        hint={visitors === null ? "PostHog is not connected" : failed(visitors) ? visitors.error : "People with an event in the last 5 minutes"}
      />
      <Stat label="Games in progress" value={fig(now.playing)} hint={now.playing ? `${games === 1 ? "1 game" : `${games} games`} being played` : "Nobody is playing now"} />
      <Stat label="Lobbies waiting" value={fig(now.lobbies)} hint="With someone sitting at them" />
    </div>
  )
}

function PeriodStats({ db, ph }: { db: DbPeriod; ph: PostHogPeriod | { error: string } | null }) {
  const events = ph && !failed(ph) ? ph : null
  const started = events ? Object.values(events.games).reduce((n, g) => n + g.started, 0) : db.started
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Stat label="Games started" value={NUM.format(started)} hint={events ? "Every table that began, kept or since deleted" : "Tables still in the database (a table everybody left is deleted)"} />
      <Stat
        label="Games finished"
        value={NUM.format(db.finished)}
        hint={started ? `${percent(db.finished, started)}% of the games started were played to the end` : "No game started"}
      />
      <Stat label="Players" value={NUM.format(db.members + db.guestSeats)} hint={`${NUM.format(db.members)} members and ${NUM.format(db.guestSeats)} guest seats in finished games`} />
      <Stat label="New members" value={NUM.format(db.signups)} hint="Accounts made in the period" />
      <Stat
        label="Visitors"
        source="PostHog"
        value={events ? NUM.format(events.visitors) : "—"}
        hint={events ? `${NUM.format(events.pageviews)} page views` : ph && failed(ph) ? ph.error : "PostHog is not connected"}
      />
      <Stat
        label="Play searches"
        source="PostHog"
        value={events ? NUM.format(events.search.started) : "—"}
        hint={
          events
            ? events.search.started
              ? `${percent(events.search.matched, events.search.started)}% found a table${events.search.meanWaitS !== null ? `, after ${duration(events.search.meanWaitS)} on average` : ""}`
              : "Nobody pressed Play"
            : "PostHog is not connected"
        }
      />
    </div>
  )
}

function GamesTable({ db, ph, now, names, period }: { db: DbPeriod; ph: PostHogPeriod | null; now: Now | null; names: Map<string, string>; period: Period }) {
  const slugs = new Set([...Object.keys(db.games), ...Object.keys(ph?.games ?? {}), ...Object.keys(now?.games ?? {})])
  const rows = [...slugs]
    .map((slug) => {
      const d = db.games[slug]
      const e = ph?.games[slug]
      const started = e ? e.started : (d?.started ?? 0)
      return { slug, started, finished: d?.finished ?? 0, abandoned: e?.abandoned ?? null, meanDurationS: d?.meanDurationS ?? null, meanPlayers: d?.meanPlayers ?? null, playing: now?.games[slug]?.playing ?? 0, lobbies: now?.games[slug]?.lobbies ?? 0 }
    })
    .filter((r) => r.started || r.finished || r.playing || r.lobbies)
    .sort((a, b) => b.started - a.started || b.finished - a.finished || b.playing - a.playing)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Games by game</CardTitle>
        <CardDescription>
          {period.long}. Started counts every table that began{ph ? "" : " and is still in the database"}; abandoned, the tables that every player left before the end.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No game was played in the period.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Game</TableHead>
                <TableHead className="text-right">Started</TableHead>
                <TableHead className="text-right">Finished</TableHead>
                <TableHead className="text-right">Abandoned</TableHead>
                <TableHead className="text-right">Completion</TableHead>
                <TableHead className="text-right">Mean length</TableHead>
                <TableHead className="text-right">Players</TableHead>
                <TableHead className="text-right">Now</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const completion = percent(r.finished, r.started)
                return (
                  <TableRow key={r.slug}>
                    <TableCell>
                      <Link href={adminHref(r.slug, "monitoring/games")} prefetch={false} className="underline-offset-4 hover:underline">
                        <GameName slug={r.slug} names={names} />
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{NUM.format(r.started)}</TableCell>
                    <TableCell className="text-right tabular-nums">{NUM.format(r.finished)}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.abandoned === null ? "—" : NUM.format(r.abandoned)}</TableCell>
                    <TableCell className="text-right tabular-nums">{completion === null ? "—" : `${Math.min(100, completion)}%`}</TableCell>
                    <TableCell className="text-right tabular-nums">{duration(r.meanDurationS)}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.meanPlayers === null ? "—" : r.meanPlayers.toLocaleString("en-GB", { maximumFractionDigits: 1 })}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {r.playing || r.lobbies ? `${r.playing} playing${r.lobbies ? ` · ${r.lobbies} waiting` : ""}` : "—"}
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

function InboxSection({ inbox, ph, names }: { inbox: Inbox | { error: string }; ph: PostHogPeriod | { error: string } | null; names: Map<string, string> }) {
  const feedbackHref = platformItem("feedback")!.href!
  const healthHref = platformItem("health")!.href!
  const byGame = (rows: { game: string; count: number }[]) => {
    const totals = new Map<string, number>()
    for (const r of rows) totals.set(r.game, (totals.get(r.game) ?? 0) + r.count)
    return [...totals].sort((a, b) => b[1] - a[1])
  }
  const errors = ph && !failed(ph) ? ph.errors : null
  const errorGames = errors
    ? [...errors.reduce((m, e) => m.set(e.game ?? "", (m.get(e.game ?? "") ?? 0) + e.count), new Map<string, number>())].sort((a, b) => b[1] - a[1])
    : []
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Card>
        <CardHeader>
          <CardTitle>New feedback</CardTitle>
          <CardDescription>Not read yet</CardDescription>
          <CardAction>
            <Button asChild size="xs" variant="outline">
              <Link href={feedbackHref}>Open</Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {failed(inbox) ? (
            <p className="text-sm text-muted-foreground">{inbox.error}</p>
          ) : (
            <Ranking
              unit="messages"
              empty="Nothing new."
              rows={byGame(inbox.feedback).map(([game, count]) => ({
                key: game,
                label: <GameName slug={game} names={names} />,
                value: count,
                detail: inbox.feedback
                  .filter((f) => f.game === game)
                  .map((f) => `${f.count} ${f.type}`)
                  .join(", "),
              }))}
            />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Open bugs</CardTitle>
          <CardDescription>Not done yet</CardDescription>
          <CardAction>
            <Button asChild size="xs" variant="outline">
              <Link href={`${feedbackHref}#bugs`}>Open</Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {failed(inbox) ? (
            <p className="text-sm text-muted-foreground">{inbox.error}</p>
          ) : (
            <Ranking
              unit="bugs"
              empty="No open bug."
              rows={byGame(inbox.bugs).map(([game, count]) => ({
                key: game,
                label: <GameName slug={game} names={names} />,
                value: count,
                detail: inbox.bugs
                  .filter((b) => b.game === game)
                  .map((b) => `${b.count} ${b.priority}`)
                  .join(", "),
              }))}
            />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Errors in the browser</CardTitle>
          <CardDescription>In the period, by game</CardDescription>
          <CardAction>
            <Button asChild size="xs" variant="outline">
              <Link href={healthHref}>Open</Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {errors === null ? (
            <p className="text-sm text-muted-foreground">{ph && failed(ph) ? ph.error : "PostHog is not connected."}</p>
          ) : (
            <Ranking unit="errors" empty="No error." rows={errorGames.map(([game, count]) => ({ key: game || "platform", label: game ? <GameName slug={game} names={names} /> : "Platform pages", value: count }))} />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Stuck tables</CardTitle>
          <CardDescription>Playing or starting, no move for {STUCK_MS / 3600_000} hours</CardDescription>
          <CardAction>
            <Button asChild size="xs" variant="outline">
              <Link href={`${healthHref}#stuck`}>Open</Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {failed(inbox) ? (
            <p className="text-sm text-muted-foreground">{inbox.error}</p>
          ) : (
            <Ranking unit="tables" empty="None." rows={byGame(inbox.stuck.map((s) => ({ game: s.game, count: 1 }))).map(([game, count]) => ({ key: game, label: <GameName slug={game} names={names} />, value: count }))} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function TrendSection({ trend, ph }: { trend: Trend | { error: string }; ph: PostHogPeriod | { error: string } | null }) {
  if (failed(trend)) return <Unavailable title="The trend could not be read" detail={trend.error} />
  const visitors = ph && !failed(ph) ? new Map(ph.visitorsPerDay.map((d) => [d.date, d.value])) : null
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Games finished per day</CardTitle>
        </CardHeader>
        <CardContent>
          <BarChart unit="games" data={trend.games.map((d) => ({ label: dayLabel(d.date), value: d.value }))} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>New members per day</CardTitle>
        </CardHeader>
        <CardContent>
          <BarChart unit="members" data={trend.signups.map((d) => ({ label: dayLabel(d.date), value: d.value }))} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Visitors per day</CardTitle>
          <CardAction>
            <span className="text-xs text-muted-foreground">PostHog</span>
          </CardAction>
        </CardHeader>
        <CardContent>
          {visitors ? (
            <BarChart unit="visitors" data={trend.days.map((date) => ({ label: dayLabel(date), value: visitors.get(date) ?? 0 }))} />
          ) : (
            <p className="text-sm text-muted-foreground">{ph && failed(ph) ? ph.error : "PostHog is not connected."}</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/** `/gamemaster`: the dashboard of the whole platform. */
export async function DashboardPage({ games, period }: { games: readonly GameEntry[]; period: Period }) {
  const at = new Date()
  const slugs = games.map((g) => g.slug)
  const names = new Map(games.map((g) => [g.slug, g.name]))
  const connected = posthogConfigured()
  const [now, visitors, db, ph, inbox, trend] = await Promise.all([
    settle(() => loadNow(at)),
    connected ? settle(loadLiveVisitors) : null,
    settle(() => loadPeriod(period.hours, at)),
    connected ? settle(() => loadPostHogPeriod(period.hours, slugs, 30)) : null,
    settle(() => loadInbox(at)),
    settle(() => loadTrend(30, at)),
  ])
  const events = ph && !failed(ph) ? ph : null
  return (
    <PlatformFrame games={games} page="dashboard" actions={<LiveRefresh at={at.toISOString()} everyMs={DASHBOARD_EVERY_MS} />}>
      <div className="flex flex-col gap-10">
        {!connected && <Unavailable title="PostHog is not connected" detail={POSTHOG_MISSING} />}
        <Section title="Right now">
          <NowSection now={now} visitors={visitors} />
        </Section>
        <Section title={period.long} description="A rolling window that ends now. Your own accounts and the tables you played alone are left out." actions={<PeriodPicker period={period} />}>
          {failed(db) ? (
            <Unavailable title="The database could not be read" detail={db.error} />
          ) : (
            <>
              <PeriodStats db={db} ph={ph} />
              <GamesTable db={db} ph={events} now={failed(now) ? null : now} names={names} period={period} />
            </>
          )}
          {events && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Most viewed games</CardTitle>
                  <CardDescription>Page views of the pages and boards of each game</CardDescription>
                </CardHeader>
                <CardContent>
                  <Ranking
                    unit="views"
                    empty="No page of a game was viewed."
                    rows={events.gamePages.slice(0, 10).map((g) => ({ key: g.game, label: <GameName slug={g.game} names={names} />, value: g.views }))}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Most wanted games to come</CardTitle>
                  <CardDescription>Visitors who asked for a game that is not playable yet</CardDescription>
                </CardHeader>
                <CardContent>
                  <Ranking unit="requests" empty="Nobody asked for a game to come." rows={events.wanted.slice(0, 10).map((w) => ({ key: w.game, label: names.get(w.game) ?? w.game, value: w.count }))} />
                </CardContent>
              </Card>
            </div>
          )}
        </Section>
        <Section title="Needs a look">
          <InboxSection inbox={inbox} ph={ph} names={names} />
        </Section>
        <Section title="Last 30 days">
          <TrendSection trend={trend} ph={ph} />
        </Section>
      </div>
    </PlatformFrame>
  )
}

/* ---------- Feedback & bugs ---------- */

const FEEDBACK_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = { bug: "destructive", suggestion: "secondary", review: "outline", other: "outline" }
const PRIORITY_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = { high: "destructive", medium: "secondary", low: "outline" }

/** `/gamemaster/feedback`: what players sent and the open bugs, every game together. Each row leads to its game's page, where it is answered, read or done. */
export async function FeedbackBugsPage({ games }: { games: readonly GameEntry[] }) {
  const names = new Map(games.map((g) => [g.slug, g.name]))
  const data = await settle(loadFeedbackAndBugs)
  return (
    <PlatformFrame games={games} page="feedback">
      {failed(data) ? (
        <Unavailable title="The database could not be read" detail={data.error} />
      ) : (
        <div className="flex flex-col gap-10">
          <Section title="Feedback" description="Not fixed or archived, the newest first. Read it, answer it, mark it fixed or archive it on its game's Feedback page.">
            <Card>
              <CardContent>
                {data.feedback.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No feedback.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Game</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Message</TableHead>
                        <TableHead>From</TableHead>
                        <TableHead className="text-right">Sent</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.feedback.map((f) => (
                        <TableRow key={f.id} className="align-top">
                          <TableCell>
                            <Link href={adminHref(f.game, "tasks/feedback")} prefetch={false} className="underline-offset-4 hover:underline">
                              <GameName slug={f.game} names={names} />
                            </Link>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col items-start gap-1">
                              <Badge variant={FEEDBACK_VARIANT[f.type] ?? "outline"}>{f.type}</Badge>
                              {f.status === "new" && <span className="text-xs text-muted-foreground">New</span>}
                            </div>
                          </TableCell>
                          <TableCell className="max-w-md whitespace-normal">
                            <p className="line-clamp-3">{f.message}</p>
                            {f.page && <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{f.page}</p>}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{f.nickname ?? "—"}</TableCell>
                          <TableCell className="text-right whitespace-nowrap text-muted-foreground">{DATE_TIME.format(new Date(f.created_at))}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </Section>
          <Section title="Open bugs" description="Not done, the newest first. Fix and tick them on their game's Bugs page.">
            <Card id="bugs">
              <CardContent>
                {data.bugs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No open bug.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Game</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Bug</TableHead>
                        <TableHead className="text-right">Added</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.bugs.map((b) => (
                        <TableRow key={b.id} className="align-top">
                          <TableCell>
                            <Link href={adminHref(b.game, "tasks/bugs")} prefetch={false} className="underline-offset-4 hover:underline">
                              <GameName slug={b.game} names={names} />
                            </Link>
                          </TableCell>
                          <TableCell>
                            <Badge variant={PRIORITY_VARIANT[b.priority] ?? "outline"}>{b.priority}</Badge>
                          </TableCell>
                          <TableCell className="max-w-md whitespace-normal">
                            <p>{b.text}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{b.category}</p>
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap text-muted-foreground">{DATE.format(new Date(b.created_at))}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </Section>
        </div>
      )}
    </PlatformFrame>
  )
}

/* ---------- Players ---------- */

function PlayerTable({ rows, empty, now }: { rows: Awaited<ReturnType<typeof loadPlayers>>["latest"]; empty: string; now: number }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
          <TableHead className="text-right">Joined</TableHead>
          <TableHead className="text-right">Games · 30 d</TableHead>
          <TableHead className="text-right">Last game</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((p) => (
          <TableRow key={`${p.nickname}#${p.tag}`}>
            <TableCell>
              <a href={profilePath({ nickname: p.nickname, tag: p.tag })} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                {p.nickname}
                <span className="text-muted-foreground">#{String(p.tag).padStart(4, "0")}</span>
              </a>
            </TableCell>
            <TableCell className="text-right whitespace-nowrap text-muted-foreground">{DATE.format(new Date(p.createdAt))}</TableCell>
            <TableCell className="text-right tabular-nums">{NUM.format(p.games)}</TableCell>
            <TableCell className="text-right tabular-nums text-muted-foreground">{p.lastGameAt ? `${since(p.lastGameAt, now)} ago` : "—"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** `/gamemaster/players`: the members, who plays and who comes back. */
export async function PlayersPage({ games }: { games: readonly GameEntry[] }) {
  const players = await settle(() => loadPlayers())
  return (
    <PlatformFrame games={games} page="players">
      {failed(players) ? (
        <Unavailable title="The database could not be read" detail={players.error} />
      ) : (
        <div className="flex flex-col gap-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Members" value={NUM.format(players.members)} hint="Accounts, yours left out" />
            <Stat label="Active · 7 d" value={NUM.format(players.active7d)} hint="Members who finished a game" />
            <Stat label="Active · 30 d" value={NUM.format(players.active30d)} hint={`${percent(players.active30d, players.members) ?? 0}% of the members`} />
            <Stat
              label="Came back"
              value={players.returning.cohort ? `${percent(players.returning.back, players.returning.cohort)}%` : "—"}
              hint={`Of the ${NUM.format(players.returning.cohort)} members who joined 8 to 30 days ago, ${NUM.format(players.returning.back)} played in the last 7 days`}
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Latest members</CardTitle>
              </CardHeader>
              <CardContent>
                <PlayerTable rows={players.latest} empty="No member yet." now={Date.parse(players.at)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Most active · 30 d</CardTitle>
                <CardDescription>Members by finished games</CardDescription>
              </CardHeader>
              <CardContent>
                <PlayerTable rows={players.mostActive} empty="No member finished a game in 30 days." now={Date.parse(players.at)} />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </PlatformFrame>
  )
}

/* ---------- Health ---------- */

function Check({ label, ok, detail }: { label: string; ok: boolean; detail?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
      <span>{label}</span>
      <span className="flex min-w-0 items-center gap-2">
        {detail && <span className="truncate text-muted-foreground">{detail}</span>}
        <Badge variant={ok ? "secondary" : "outline"}>{ok ? "OK" : "To do"}</Badge>
      </span>
    </div>
  )
}

/** `/gamemaster/health`: the errors of the browser, the stuck tables, the services and every game of the registry. */
export async function PlatformHealthPage({ games }: { games: readonly GameEntry[] }) {
  const names = new Map(games.map((g) => [g.slug, g.name]))
  const connected = posthogConfigured()
  const [ph, inbox, analytics] = await Promise.all([
    connected ? settle(() => loadPostHogPeriod(24, games.map((g) => g.slug), 30)) : null,
    settle(() => loadInbox()),
    loadWebAnalytics().catch(() => null),
  ])
  const env = process.env.VERCEL_ENV ?? process.env.NODE_ENV
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7)
  return (
    <PlatformFrame games={games} page="health">
      <div className="flex flex-col gap-10">
        <Section title="Errors in the browser" description="Last 24 hours, the most frequent first (PostHog's exception capture). Open PostHog's Error tracking for the stack traces.">
          <Card>
            <CardContent>
              {ph === null ? (
                <p className="text-sm text-muted-foreground">{POSTHOG_MISSING}</p>
              ) : failed(ph) ? (
                <p className="text-sm text-muted-foreground">{ph.error}</p>
              ) : ph.errors.length === 0 ? (
                <p className="text-sm text-muted-foreground">No error in 24 hours.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Where</TableHead>
                      <TableHead>Error</TableHead>
                      <TableHead className="text-right">Times</TableHead>
                      <TableHead className="text-right">People</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ph.errors.map((e, i) => (
                      <TableRow key={i} className="align-top">
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            {e.game ? <GameName slug={e.game} names={names} /> : <span>Platform</span>}
                            <span className="font-mono text-xs text-muted-foreground">{e.path}</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-lg whitespace-normal">
                          <p className="font-mono text-xs">{e.type}</p>
                          <p className="line-clamp-2 text-sm text-muted-foreground">{e.message}</p>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{NUM.format(e.count)}</TableCell>
                        <TableCell className="text-right tabular-nums">{NUM.format(e.people)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </Section>
        <Section title="Stuck tables" description={`Playing or starting with no move for ${STUCK_MS / 3600_000} hours: nobody plays them, and only the nightly clean-up removes them, after their retention.`}>
          <Card id="stuck">
            <CardContent>
              {failed(inbox) ? (
                <p className="text-sm text-muted-foreground">{inbox.error}</p>
              ) : inbox.stuck.length === 0 ? (
                <p className="text-sm text-muted-foreground">No stuck table.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Game</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Players</TableHead>
                      <TableHead className="text-right">Last move</TableHead>
                      <TableHead>
                        <span className="sr-only">Watch</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inbox.stuck.slice(0, 50).map((t) => (
                      <TableRow key={`${t.game}/${t.code}`}>
                        <TableCell>
                          <GameName slug={t.game} names={names} />
                        </TableCell>
                        <TableCell className="font-mono">{t.code}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{t.status === "playing" ? "Playing" : "Starting"}</Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{t.players}</TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{since(t.updatedAt, Date.parse(inbox.at))} ago</TableCell>
                        <TableCell className="text-right">
                          {t.status === "playing" && (
                            <Button asChild size="xs" variant="outline">
                              <a href={`${GAMEMASTER_PATH}/${t.game}/watch/${t.code}`}>Watch</a>
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {!failed(inbox) && inbox.stuck.length > 50 && <p className="pt-3 text-sm text-muted-foreground">And {NUM.format(inbox.stuck.length - 50)} more, the oldest shown first.</p>}
            </CardContent>
          </Card>
        </Section>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Services <Badge variant="outline">{env}</Badge>
              </CardTitle>
              {commit && (
                <CardAction>
                  <Badge variant="outline" className="font-mono">
                    {commit}
                  </Badge>
                </CardAction>
              )}
            </CardHeader>
            <CardContent className="divide-y">
              <Check label="Supabase" ok={!failed(inbox)} />
              <Check label="PostHog (reads)" ok={connected && !!ph && !failed(ph)} detail={connected ? undefined : "POSTHOG_PERSONAL_API_KEY"} />
              <Check label="Gamemaster account" ok={adminConfigured()} />
              <Check label="Vercel Web Analytics" ok={!!analytics && !("error" in analytics)} />
              <Check label="Your accounts hidden" ok={!!process.env.GAMEMASTER_HIDDEN_MEMBERS?.trim()} detail={process.env.GAMEMASTER_HIDDEN_MEMBERS?.trim() ? undefined : "GAMEMASTER_HIDDEN_MEMBERS"} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Games</CardTitle>
              <CardDescription>Every game of the registry (packages/games)</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Game</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Sanity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {games.map((g) => {
                    const writable = sanityWritable(g)
                    return (
                      <TableRow key={g.slug}>
                        <TableCell className="max-w-48">
                          <Link href={adminHref(g.slug)} prefetch={false} className="underline-offset-4 hover:underline">
                            <GameName slug={g.slug} names={names} />
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Badge variant={g.live ? "secondary" : "outline"}>{g.live ? (g.indexable ? "Live · indexed" : "Live") : "Coming soon"}</Badge>
                        </TableCell>
                        <TableCell>
                          {sanityConfigured(g) ? (
                            <Badge variant={writable ? "secondary" : "outline"} title={writable ? g.sanityProjectId : `${writeTokenName(g.slug)} is missing`}>
                              {writable ? "Connected" : "Read-only"}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">Not set</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </PlatformFrame>
  )
}
