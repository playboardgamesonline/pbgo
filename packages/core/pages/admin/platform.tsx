import Link from "next/link"
import { redirect } from "next/navigation"
import { Alert, AlertDescription, AlertTitle } from "@pbgo/ui/platform/alert"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { AdminShell, PageHeader } from "../../components/admin/admin-shell"
import { GameMark } from "../../components/admin/game-switcher"
import { adminHref, GAMEMASTER_PATH, LOGIN_PATH, platformItem, playerHref } from "../../lib/admin-nav"
import type { GameEntry } from "../../lib/binding"
import { type PeriodKey, PERIODS, percent } from "../../lib/gamemaster-stats"
import { sanityConfigured } from "../../sanity/client"
import { sanityWritable, writeTokenName } from "../../sanity/write-client"
import { adminConfigured, isAdmin } from "../../server/admin"
import { type FeedbackRow, hiddenMembers, type Inbox, loadFeedbackAndBugs, loadInbox, loadPeople, loadPlayers, newFeedbackCount, STUCK_MS } from "../../server/dashboard"
import { loadPlayerDirectory, loadPostHogPeriod, posthogConfigured, type PostHogPeriod } from "../../server/posthog"
import { loadWebAnalytics } from "../../server/vercel"
import { cn } from "@pbgo/ui/utils"
import { plural, since } from "./live"
import { ActivityChart } from "../../components/admin/charts"
import { BarList } from "../../components/admin/figures"
import { Country } from "../../components/admin/flag"
import { Fill, PeriodPicker, PeriodScope, Rise } from "../../components/admin/motion"
import { StatTile } from "../../components/admin/stat-tile"
import { switcherGames } from "./games"
import { GROUP_MIN_TABLES, type Group, type Person } from "../../lib/player-groups"
import { countryName } from "../../lib/local-hours"
import { directoryFacets, directoryHref, directoryQueryOf, directoryTotals, filterDirectory, pageLinks, pageOf, type DirectoryPlayer, type DirectoryQuery } from "../../lib/player-directory"
import { PlayerFilters } from "../../components/admin/player-filters"

/*
 * The platform's own pages of the gamemaster: Feedback & bugs, Players and Health, every game together, and the parts the Dashboard
 * (`platform-dashboard.tsx`) and the Usage page (`platform-usage.tsx`) share with them. Read on each request.
 */

export const NUM = new Intl.NumberFormat("en-GB")
const DATE_TIME = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })
const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" })



/**
 * Signs in first, then draws the page in the platform's sidebar, under its title, which stays at the top while the page scrolls. A page that has a period gives it (`fallback` is the one its address leaves out), and its choice stands beside the title;
 * what it redraws is in a `PeriodContent`.
 */
export async function PlatformFrame({ games, page, title, actions, period, children }: { period?: { current: PeriodKey; fallback: PeriodKey }; games: readonly GameEntry[]; page: string; title?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  const item = platformItem(page)!
  if (!(await isAdmin())) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(item.href ?? GAMEMASTER_PATH)}`)
  const feedback = await newFeedbackCount().catch(() => null)
  return (
    <AdminShell games={switcherGames(games)} game={null} platformCounts={{ feedback }}>
      <PeriodScope>
        <PageHeader
          sticky
          title={title ?? item.label}
          actions={
            <>
              {actions}
              {period && <PeriodPicker current={period.current} options={PERIODS.map((p) => ({ key: p.key, label: p.label, href: p.key === period.fallback ? item.href! : `${item.href}?period=${p.key}` }))} />}
            </>
          }
        />
        {children}
      </PeriodScope>
    </AdminShell>
  )
}

/** Reads one source; its failure is shown in its place, never the page's. */
export async function settle<T>(load: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await load()
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
}

export const failed = <T,>(value: T | { error: string }): value is { error: string } => typeof value === "object" && value !== null && "error" in value


export function Section({ id, title, description, actions, children }: { id?: string; title: string; description?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-4">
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

export function Unavailable({ title, detail }: { title: string; detail: string }) {
  return (
    <Alert>
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{detail}</AlertDescription>
    </Alert>
  )
}

export const POSTHOG_MISSING =
  "Add POSTHOG_PERSONAL_API_KEY (a personal API key of PostHog with the query:read scope) and POSTHOG_PROJECT_ID to the vault, then run pnpm setup-env: visitors, pages, searches and the errors of the browser come from PostHog."

export function GameName({ slug, names }: { slug: string; names: Map<string, string> }) {
  const name = names.get(slug) ?? slug
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <GameMark game={{ name, slug }} />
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

export function InboxSection({ inbox, ph, names }: { inbox: Inbox | { error: string }; ph: PostHogPeriod | { error: string } | null; names: Map<string, string> }) {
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

/* ---------- Feedback & bugs ---------- */

const FEEDBACK_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = { bug: "destructive", suggestion: "secondary", review: "outline", other: "outline" }
const PRIORITY_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = { high: "destructive", medium: "secondary", low: "outline" }

/** A week before now, in ms. */
const weekAgo = () => Date.now() - 7 * 24 * 3600_000

/** The mark of a game in beta beside its name. */
const BetaBadge = () => <Badge variant="outline">Beta</Badge>

/** The games in beta, each with what its players sent, the newest first: how much is new, how much came in 7 days, and the last message. */
function BetaGames({ games, feedback, names }: { games: readonly GameEntry[]; feedback: FeedbackRow[]; names: Map<string, string> }) {
  const week = weekAgo()
  return (
    <Section title="Games in beta" description="What the players of these games sent, from the line under the logo or from the menu.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {games.map((game) => {
          const rows = feedback.filter((f) => f.game === game.slug)
          const fresh = rows.filter((f) => f.status === "new").length
          const lastWeek = rows.filter((f) => Date.parse(f.created_at) > week).length
          return (
            <Card key={game.slug}>
              <CardHeader>
                <CardTitle>
                  <Link href={adminHref(game.slug, "tasks/feedback")} prefetch={false} className="underline-offset-4 hover:underline">
                    <GameName slug={game.slug} names={names} />
                  </Link>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                <p className="tabular-nums">
                  {NUM.format(fresh)} new <span className="text-muted-foreground">· {NUM.format(lastWeek)} in 7 days · {NUM.format(rows.length)} not archived</span>
                </p>
                <p className="line-clamp-3 text-muted-foreground">{rows[0]?.message ?? "No feedback yet."}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </Section>
  )
}

/** The head of Feedback & bugs: how much waits, and where it comes from. */
function FeedbackOverview({ data, names }: { data: Awaited<ReturnType<typeof loadFeedbackAndBugs>>; names: Map<string, string> }) {
  const fresh = data.feedback.filter((f) => f.status === "new").length
  const high = data.bugs.filter((b) => b.priority === "high").length
  const week = weekAgo()
  const lastWeek = data.feedback.filter((f) => Date.parse(f.created_at) > week).length
  const count = <T,>(rows: T[], key: (r: T) => string) => [...rows.reduce((m, r) => m.set(key(r), (m.get(key(r)) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1])
  const byGame = count([...data.feedback.map((f) => f.game), ...data.bugs.map((b) => b.game)], (g) => g)
  return (
    <>
      <Rise className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="New feedback" value={fresh} hint="Not read yet" tone={fresh ? "gold" : undefined} />
        <StatTile label="Feedback · 7 days" value={lastWeek} hint={`${NUM.format(data.feedback.length)} not archived`} />
        <StatTile label="Open bugs" value={data.bugs.length} hint="Not done yet" />
        <StatTile label="High priority" value={high} hint="Bugs to fix first" tone={high ? "destructive" : undefined} />
      </Rise>
      <Rise order={1} className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>By game</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList rows={byGame.map(([g, n]) => ({ key: g, label: <GameName slug={g} names={names} />, value: n }))} empty="Nothing waits." />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Feedback by type</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList rows={count(data.feedback, (f) => f.type).map(([t, n]) => ({ key: t, label: <span className="capitalize">{t}</span>, value: n }))} empty="No feedback." />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Bugs by priority</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList
              rows={["high", "medium", "low"].map((p) => ({ key: p, label: <span className="capitalize">{p}</span>, value: data.bugs.filter((b) => b.priority === p).length })).filter((r) => r.value)}
              empty="No open bug."
            />
          </CardContent>
        </Card>
      </Rise>
    </>
  )
}

/** `/gamemaster/feedback`: what players sent and the open bugs, every game together. Each row leads to its game's page, where it is answered, read or done. */
export async function FeedbackBugsPage({ games }: { games: readonly GameEntry[] }) {
  const names = new Map(games.map((g) => [g.slug, g.name]))
  const beta = games.filter((g) => g.live && g.beta)
  const betaSlugs = new Set(beta.map((g) => g.slug))
  const data = await settle(loadFeedbackAndBugs)
  return (
    <PlatformFrame games={games} page="feedback">
      {failed(data) ? (
        <Unavailable title="The database could not be read" detail={data.error} />
      ) : (
        <div className="flex flex-col gap-10">
          <FeedbackOverview data={data} names={names} />
          {beta.length > 0 && <BetaGames games={beta} feedback={data.feedback} names={names} />}
          <Section title="Feedback">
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
                            {f.game === "platform" ? (
                              <span>Platform</span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <Link href={adminHref(f.game, "tasks/feedback")} prefetch={false} className="min-w-0 underline-offset-4 hover:underline">
                                  <GameName slug={f.game} names={names} />
                                </Link>
                                {betaSlugs.has(f.game) && <BetaBadge />}
                              </div>
                            )}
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
                          <TableCell className="text-muted-foreground">
                            {f.nickname ?? (f.email ? "" : "—")}
                            {f.email && (
                              <a href={`mailto:${f.email}`} className="block truncate underline-offset-4 hover:underline">
                                {f.email}
                              </a>
                            )}
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap text-muted-foreground">{DATE_TIME.format(new Date(f.created_at))}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </Section>
          <Section title="Open bugs">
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

function PlayerList({ rows, empty, now, show }: { rows: Awaited<ReturnType<typeof loadPlayers>>["latest"]; empty: string; now: number; show: "joined" | "games" }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  const max = Math.max(1, ...rows.map((r) => r.games))
  return (
    <ul className="flex flex-col">
      {rows.map((p) => (
        <li key={`${p.nickname}#${p.tag}`} className="flex items-center gap-3 border-b py-2.5 text-sm last:border-b-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs uppercase" aria-hidden="true">
            {p.nickname.slice(0, 2)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <a href={playerHref(p)} className="truncate underline-offset-4 hover:underline">
              {p.nickname}
              <span className="text-muted-foreground">#{String(p.tag).padStart(4, "0")}</span>
            </a>
            <span className="text-xs text-muted-foreground">
              {show === "joined" ? `Joined ${DATE.format(new Date(p.createdAt))}` : p.lastGameAt ? `Last game ${since(p.lastGameAt, now)} ago` : "No game yet"}
            </span>
          </div>
          {show === "games" ? (
            <div className="flex w-32 shrink-0 items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <Fill className="h-full rounded-full bg-primary" percent={(p.games / max) * 100} />
              </div>
              <span className="w-6 text-right tabular-nums">{NUM.format(p.games)}</span>
            </div>
          ) : (
            <span className="shrink-0 text-right text-xs text-muted-foreground tabular-nums">{p.games ? `${NUM.format(p.games)} ${p.games === 1 ? "game" : "games"}` : "—"}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

/** A person's name as the gamemaster reads it: a member's handle leads to their profile, a guest is said so. */
function PersonName({ person }: { person: Person }) {
  if (person.kind === "member" && person.tag !== null)
    return (
      <a href={playerHref({ nickname: person.nickname, tag: person.tag })} className="truncate underline-offset-4 hover:underline">
        {person.nickname}
        <span className="text-muted-foreground">#{String(person.tag).padStart(4, "0")}</span>
      </a>
    )
  return <span className="truncate">{person.nickname}</span>
}

function Initials({ person }: { person: Person }) {
  return (
    <span
      className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-xs uppercase", person.kind === "member" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground")}
      aria-hidden="true"
    >
      {person.nickname.slice(0, 2)}
    </span>
  )
}

/** What the Players page draws at most, so that a busy month stays light: groups, names in a group, rows of the list */
const GROUP_CARDS = 6
const GROUP_CHIPS = 8
const PEOPLE_ROWS = 40

/** A group of friends: who is in it, how often they played together, and what. */
function GroupCard({ group, byKey, names, now }: { group: Group; byKey: Map<string, Person>; names: Map<string, string>; now: number }) {
  const everyone = group.people.map((k) => byKey.get(k)!).filter(Boolean)
  const members = everyone.slice(0, GROUP_CHIPS)
  const max = Math.max(1, ...group.games.map((g) => g.tables))
  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle className="truncate">{group.name}</CardTitle>
        <CardDescription>
          {plural(group.tables, "table")} together · last {since(group.lastPlayed, now)} ago
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-1.5">
          {members.map((p) => (
            <span key={p.key} className="flex items-center gap-1.5 rounded-full bg-muted py-0.5 pr-2.5 pl-0.5 text-xs">
              <span className={cn("flex size-5 items-center justify-center rounded-full uppercase", p.kind === "member" ? "bg-primary/20 text-primary" : "bg-background text-muted-foreground")}>
                {p.nickname.slice(0, 1)}
              </span>
              <span className="max-w-24 truncate">{p.nickname}</span>
            </span>
          ))}
          {everyone.length > members.length && <span className="self-center px-1 text-xs text-muted-foreground">+{NUM.format(everyone.length - members.length)}</span>}
        </div>
        <ul className="flex flex-col gap-2">
          {group.games.slice(0, 3).map((g) => (
            <li key={g.game} className="flex items-center gap-2 text-sm">
              <GameMark game={{ name: names.get(g.game) ?? g.game, slug: g.game }} />
              <span className="w-28 truncate">{names.get(g.game) ?? g.game}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(g.tables / max) * 100}%` }} />
              </div>
              <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">{g.tables}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

/** Every member and guest who sat at a table of the last 30 days, the latest seen first. */
function PeopleTable({ people, groups, names, now }: { people: Person[]; groups: Group[]; names: Map<string, string>; now: number }) {
  if (people.length === 0) return <p className="py-4 text-sm text-muted-foreground">Nobody played in 30 days.</p>
  const max = Math.max(1, ...people.map((p) => p.tables))
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Player</TableHead>
          <TableHead>Group</TableHead>
          <TableHead>Games</TableHead>
          <TableHead className="w-40">Tables</TableHead>
          <TableHead className="text-right">Last seen</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {people.slice(0, PEOPLE_ROWS).map((p) => (
          <TableRow key={p.key}>
            <TableCell>
              <div className="flex min-w-0 items-center gap-2.5">
                <Initials person={p} />
                <div className="flex min-w-0 flex-col">
                  <PersonName person={p} />
                  <span className="text-xs text-muted-foreground">{p.kind === "member" ? "Member" : "Guest"} · since {DATE.format(new Date(p.firstSeen))}</span>
                </div>
              </div>
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">{p.group === null ? "—" : groups[p.group]?.name}</TableCell>
            <TableCell>
              <div className="flex -space-x-1.5">
                {p.games.slice(0, 3).map((g) => (
                  <GameMark key={g} game={{ name: names.get(g) ?? g, slug: g }} className="ring-2 ring-card" />
                ))}
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(p.tables / max) * 100}%` }} />
                </div>
                <span className="w-6 text-right text-xs tabular-nums">{p.tables}</span>
              </div>
            </TableCell>
            <TableCell className="text-right text-sm text-muted-foreground tabular-nums">{since(p.lastSeen, now)} ago</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** One page of every player since the analytics began, with its search, its filters and its pages (`lib/player-directory.ts`). */
function PlayerDirectory({
  all,
  query,
  names,
  now,
}: {
  all: DirectoryPlayer[];
  query: DirectoryQuery;
  names: Map<string, string>;
  now: number;
}) {
  const facets = directoryFacets(all);
  const kept = filterDirectory(all, query);
  const { rows, page, pages } = pageOf(kept, query.page);
  const base = `${GAMEMASTER_PATH}/players`;
  const filtered =
    query.q !== "" ||
    query.kind !== "all" ||
    query.game !== "" ||
    query.country !== "";
  return (
    <Section
      id="players"
      title="Every player"
      description={
        filtered
          ? `${plural(kept.length, "player")} of ${NUM.format(all.length)}`
          : `${plural(all.length, "player")} since ${DATE.format(new Date(Math.min(...all.map((p) => p.firstSeen))))}`
      }
    >
      <PlayerFilters
        query={query}
        games={facets.games.map((g) => ({
          key: g.key,
          label: names.get(g.key) ?? g.key,
          n: g.n,
        }))}
        countries={facets.countries.map((c) => ({
          key: c.key,
          label: countryName(c.key),
          n: c.n,
        }))}
      />
      <Card className="py-2">
        <CardContent>
          {rows.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              No player matches.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Player</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Games</TableHead>
                  <TableHead className="text-right">Tables</TableHead>
                  <TableHead className="text-right">First seen</TableHead>
                  <TableHead className="text-right">Last seen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center rounded-full text-xs uppercase",
                            p.kind === "member"
                              ? "bg-primary/15 text-primary"
                              : "bg-muted text-muted-foreground",
                          )}
                          aria-hidden="true"
                        >
                          {p.name.slice(0, 2)}
                        </span>
                        <div className="flex min-w-0 flex-col">
                          {p.memberId ? (
                            <a
                              href={`${GAMEMASTER_PATH}/players/${p.memberId}`}
                              className="truncate underline-offset-4 hover:underline"
                            >
                              {p.name}
                            </a>
                          ) : (
                            <span className="truncate">{p.name}</span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {p.kind === "member" ? "Member" : "Guest"}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.country ? <Country code={p.country} /> : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex -space-x-1.5">
                        {p.played.slice(0, 4).map((g) => (
                          <GameMark
                            key={g}
                            game={{ name: names.get(g) ?? g, slug: g }}
                            className="ring-2 ring-card"
                          />
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-sm tabular-nums">
                      {NUM.format(p.tables)}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                      {DATE.format(new Date(p.firstSeen))}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                      {since(new Date(p.lastSeen).toISOString(), now)} ago
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {pages > 1 && (
        <nav
          aria-label="Pages of players"
          className="flex flex-wrap items-center justify-center gap-1"
        >
          <Button
            asChild
            variant="ghost"
            size="sm"
            aria-disabled={page === 1}
            className={cn(page === 1 && "pointer-events-none opacity-50")}
          >
            <Link
              href={`${directoryHref(base, query, { page: page - 1 })}#players`}
              scroll={false}
            >
              Previous
            </Link>
          </Button>
          {pageLinks(page, pages).map((n, i) =>
            n === null ? (
              <span
                key={`gap-${i}`}
                className="px-1 text-sm text-muted-foreground"
              >
                …
              </span>
            ) : (
              <Button
                key={n}
                asChild
                variant={n === page ? "secondary" : "ghost"}
                size="sm"
              >
                <Link
                  href={`${directoryHref(base, query, { page: n })}#players`}
                  scroll={false}
                  aria-current={n === page ? "page" : undefined}
                >
                  {n}
                </Link>
              </Button>
            ),
          )}
          <Button
            asChild
            variant="ghost"
            size="sm"
            aria-disabled={page === pages}
            className={cn(page === pages && "pointer-events-none opacity-50")}
          >
            <Link
              href={`${directoryHref(base, query, { page: page + 1 })}#players`}
              scroll={false}
            >
              Next
            </Link>
          </Button>
        </nav>
      )}
    </Section>
  );
}

/** `/gamemaster/players`: the members, who plays and who comes back. */
export async function PlayersPage({ games, searchParams = {} }: { games: readonly GameEntry[]; searchParams?: Record<string, string | string[] | undefined> }) {
  const names = new Map(games.map((g) => [g.slug, g.name]))
  const query = directoryQueryOf(searchParams)
  const [players, crowd, directory] = await Promise.all([
    settle(() => loadPlayers()),
    settle(() => loadPeople()),
    posthogConfigured() ? settle(() => loadPlayerDirectory(hiddenMembers())) : null,
  ])
  const everyone = directory && !failed(directory) && directory.length > 0 ? directory : null
  const totals = everyone ? directoryTotals(everyone) : null
  const byKey = failed(crowd) ? new Map<string, Person>() : new Map(crowd.people.map((p) => [p.key, p]))
  return (
    <PlatformFrame games={games} page="players">
      {failed(players) ? (
        <Unavailable title="The database could not be read" detail={players.error} />
      ) : (
        <div className="flex flex-col gap-6">
          <Rise className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {totals ? (
              <StatTile label="Players · all time" value={totals.players} hint={`${totals.guestShare} % guests · ${plural(totals.members, "member")} · ${plural(totals.guests, "guest")}`} />
            ) : (
              <StatTile
                label="Players · 30 days"
                value={failed(crowd) ? null : crowd.people.length}
                hint={failed(crowd) ? "Tables could not be read" : `${plural(crowd.people.filter((p) => p.kind === "member").length, "member")} · ${plural(crowd.people.filter((p) => p.kind === "guest").length, "guest")}`}
              />
            )}
            <StatTile label="Members" value={players.members} hint={`${NUM.format(players.active30d)} played in 30 days`} series={players.days.map((d) => d.members)} />
            <StatTile label="Groups of friends" value={failed(crowd) ? null : crowd.groups.length} hint={`Shared ${GROUP_MIN_TABLES} tables or more`} />
            <StatTile
              label="Came back"
              value={players.returning.cohort ? (percent(players.returning.back, players.returning.cohort) ?? 0) : null}
              format="percent"
              hint={`${NUM.format(players.returning.back)} of ${NUM.format(players.returning.cohort)} who joined 8 to 30 days ago`}
            />
          </Rise>
          <Rise order={1}>
            <Card className="gap-0 overflow-hidden py-0">
              <ActivityChart
                times={players.days.map((d) => d.at)}
                hourly={false}
                metrics={[
                  { key: "active", label: "Active members", total: NUM.format(players.active30d), values: players.days.map((d) => d.active) },
                  { key: "signups", label: "Sign-ups", total: NUM.format(players.days.reduce((n, d) => n + d.signups, 0)), values: players.days.map((d) => d.signups) },
                ]}
              />
            </Card>
          </Rise>
          {!failed(crowd) && crowd.groups.length > 0 && (
            <Section title="Groups of friends">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {crowd.groups.slice(0, GROUP_CARDS).map((g) => (
                  <GroupCard key={g.name + g.lastPlayed} group={g} byKey={byKey} names={names} now={Date.parse(crowd.at)} />
                ))}
              </div>
              {crowd.groups.length > GROUP_CARDS && <p className="text-xs text-muted-foreground">The {GROUP_CARDS} most recent of {NUM.format(crowd.groups.length)} groups</p>}
            </Section>
          )}
          {everyone ? (
            <PlayerDirectory all={everyone} query={query} names={names} now={Date.parse(players.at)} />
          ) : (
            !failed(crowd) && (
            <Section title="Everybody · 30 days" description={crowd.people.length > PEOPLE_ROWS ? `The ${PEOPLE_ROWS} seen last of ${NUM.format(crowd.people.length)}` : undefined}>
              <Card className="py-2">
                <CardContent>
                  <PeopleTable people={crowd.people} groups={crowd.groups} names={names} now={Date.parse(crowd.at)} />
                </CardContent>
              </Card>
            </Section>
            )
          )}
          <Rise order={3} className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Latest members</CardTitle>
              </CardHeader>
              <CardContent>
                <PlayerList rows={players.latest} empty="No member yet." now={Date.parse(players.at)} show="joined" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Most active members · 30 days</CardTitle>
              </CardHeader>
              <CardContent>
                <PlayerList rows={players.mostActive} empty="No member finished a game in 30 days." now={Date.parse(players.at)} show="games" />
              </CardContent>
            </Card>
          </Rise>
        </div>
      )}
    </PlatformFrame>
  )
}

/* ---------- Health ---------- */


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
  const checks = [
    { label: "Supabase", ok: !failed(inbox), detail: failed(inbox) ? inbox.error : undefined },
    { label: "PostHog (reads)", ok: connected && !!ph && !failed(ph), detail: connected ? (ph && failed(ph) ? ph.error : undefined) : "POSTHOG_PERSONAL_API_KEY" },
    { label: "Gamemaster account", ok: adminConfigured() },
    { label: "Vercel Web Analytics", ok: !!analytics && !("error" in analytics), detail: "VERCEL_TOKEN" },
    { label: "Your accounts hidden", ok: !!process.env.GAMEMASTER_HIDDEN_MEMBERS?.trim(), detail: "GAMEMASTER_HIDDEN_MEMBERS" },
  ]
  return (
    <PlatformFrame games={games} page="health">
      <div className="flex flex-col gap-10">
        <Rise className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Errors · 24 h" value={ph && !failed(ph) ? ph.errors.reduce((n, e) => n + e.count, 0) : null} hint={ph && !failed(ph) ? `${NUM.format(ph.errors.reduce((n, e) => n + e.people, 0))} people hit one` : "PostHog is not connected"} tone={ph && !failed(ph) && ph.errors.length ? "gold" : undefined} />
          <StatTile label="Stuck tables" value={failed(inbox) ? null : inbox.stuck.length} hint={`No move for ${STUCK_MS / 3600_000} hours`} tone={!failed(inbox) && inbox.stuck.length ? "gold" : undefined} />
          <StatTile label="Services up" value={checks.filter((c) => c.ok).length} hint={`of ${checks.length} · ${env}${commit ? ` · ${commit}` : ""}`} tone={checks.every((c) => c.ok) ? "success" : "gold"} />
          <StatTile label="Live games" value={games.filter((g) => g.live).length} hint={`${games.length} in the registry`} />
        </Rise>
        <Rise order={1} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {checks.map((c) => (
            <div key={c.label} className="flex items-center gap-3 rounded-xl bg-card px-4 py-3 ring-1 ring-border">
              <span className={cn("size-2.5 shrink-0 rounded-full", c.ok ? "bg-success" : "bg-piece-gold")} aria-hidden="true" />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm">{c.label}</span>
                <span className="truncate text-xs text-muted-foreground">{c.ok ? "OK" : (c.detail ?? "To do")}</span>
              </div>
            </div>
          ))}
        </Rise>
        <Section title="Errors in the browser">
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
        <Section title="Stuck tables">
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
                    {inbox.stuck.slice(0, 12).map((t) => (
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
              {!failed(inbox) && inbox.stuck.length > 12 && <p className="pt-3 text-sm text-muted-foreground">And {NUM.format(inbox.stuck.length - 12)} more.</p>}
            </CardContent>
          </Card>
        </Section>
        <Section title="Games">
          <Rise className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {[...games]
              .sort((x, y) => Number(y.live) - Number(x.live))
              .map((g) => {
                const writable = sanityWritable(g)
                const sanity = sanityConfigured(g) ? (writable ? "Sanity connected" : `${writeTokenName(g.slug)} missing`) : "No Sanity project"
                return (
                  <Link
                    key={g.slug}
                    href={adminHref(g.slug)}
                    prefetch={false}
                    className="flex items-center gap-3 rounded-xl bg-card px-4 py-3 ring-1 ring-border transition-colors duration-fast ease-standard hover:bg-accent/40"
                  >
                    <GameMark game={{ name: names.get(g.slug) ?? g.slug, slug: g.slug }} size="default" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm">{names.get(g.slug) ?? g.slug}</span>
                      <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                        <span className={cn("size-1.5 shrink-0 rounded-full", sanityConfigured(g) && writable ? "bg-success" : "bg-piece-gold")} aria-hidden="true" />
                        {sanity}
                      </span>
                    </div>
                    <Badge variant={g.live ? "secondary" : "outline"}>{g.live ? (g.indexable ? "Live" : "Live · hidden") : "Soon"}</Badge>
                  </Link>
                )
              })}
          </Rise>
        </Section>
      </div>
    </PlatformFrame>
  )
}
