import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Card, CardContent } from "@pbgo/ui/platform/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { cn } from "@pbgo/ui/utils"
import { UsageBar } from "../../components/admin/figures"
import { Gauge, Rise } from "../../components/admin/motion"
import type { GameEntry } from "../../lib/binding"
import { amount, CHECKED_ON, daysToLimit, fill, type Limit, type Service, SERVICES, VERCEL_PRO } from "../../lib/plan-limits"
import { loadLoopsUsage, loadPostHogPlanUsage, loadSanityUsage, loadSupabaseUsage, loadVercelUsage, type Reading, type VercelUsage } from "../../server/usage"
import { NUM, PlatformFrame, Section } from "./platform"

/*
 * The gamemaster's Usage page (`/gamemaster/usage`): for each service the platform runs on, what it used of its plan's allowance (the free one, or Vercel's Pro while the team is on it),
 * how full each measure is and, for a monthly one, when it would reach its limit at the pace of the month so far. The limits are
 * `lib/plan-limits.ts`, the readings `server/usage.ts`; a measure that no API gives is said so, with the service's own usage page.
 */

type State = ReturnType<typeof fill>["state"]

/** One measure of a service: its limit, and what was used when it is known. */
type Row = {
  limit: Limit
  used: number | null
  note?: string
  /** What a day uses now, when it is known better than by the mean since the counts started */
  perDay?: number
}

const STATE_LABEL: Record<State, string> = { fine: "Far from the limit", watch: "Worth watching", near: "Near the limit", over: "Over the limit" }

/** The day a billing cycle starts, "26 December" */
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })

/** How far into the month the counts are, in days (the services count from the 1st, UTC). */
function monthDays(now: Date): number {
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  return Math.max(1 / 24, (now.getTime() - start) / 86_400_000)
}

function worst(rows: Row[]): { share: number; state: State } | null {
  const known = rows.filter((r) => r.used !== null).map((r) => fill(r.used!, r.limit.limit))
  if (known.length === 0) return null
  return known.reduce((a, b) => (b.share > a.share ? b : a))
}

function StateBadge({ state }: { state: State | null }) {
  if (state === null) return <Badge variant="outline">Not measured</Badge>
  return (
    <Badge variant="outline" className={cn(state === "over" || state === "near" ? "border-destructive/40 text-destructive" : state === "watch" ? "border-piece-gold/40 text-piece-gold" : "border-success/40 text-success")}>
      {STATE_LABEL[state]}
    </Badge>
  )
}

/** The head of the page: one card a service, a ring for its fullest measure; the card leads to the service's section. */
function Overview({ items }: { items: { service: Service; rows: Row[]; reason?: string }[] }) {
  return (
    <Rise className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {items.map(({ service, rows, reason }) => {
        const top = worst(rows)
        const measured = rows.filter((r) => r.used !== null).length
        return (
          <a key={service.key} href={`#${service.key}`} className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
            <Card className="h-full items-center gap-3 text-center transition-colors duration-fast ease-standard group-hover:bg-accent/40">
              <CardContent className="flex flex-col items-center gap-3">
                <Gauge share={top?.share ?? null} state={top?.state ?? "fine"} />
                <div className="flex flex-col items-center gap-1">
                  <span className="text-base">{service.name}</span>
                  <span className="text-xs text-muted-foreground">{service.plan}</span>
                </div>
                <StateBadge state={top?.state ?? null} />
                <span className="text-xs text-muted-foreground" title={reason}>
                  {reason ? "Not read" : `${measured}/${rows.length} measures read`}
                </span>
              </CardContent>
            </Card>
          </a>
        )
      })}
    </Rise>
  )
}

function formatShare(share: number): string {
  const p = share * 100
  if (p === 0) return "0%"
  if (p < 0.1) return "<0.1%"
  return `${p < 10 ? p.toFixed(1) : Math.round(p)}%`
}

/** A service's measures, each with its bar and, for a monthly one, when it would run out at the pace since the counts started, `elapsed` days ago; they start again in `left` days. */
function MeasureTable({ rows, elapsed, left }: { rows: Row[]; elapsed: number; left: number }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Measure</TableHead>
          <TableHead className="text-right">Used</TableHead>
          <TableHead className="text-right">Allowance</TableHead>
          <TableHead className="w-[28%]">
            <span className="sr-only">Share</span>
          </TableHead>
          <TableHead className="text-right">Share</TableHead>
          <TableHead className="text-right">At this pace</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ limit, used, note, perDay }) => {
          const f = used === null ? null : fill(used, limit.limit)
          const pace = perDay ?? (used ?? 0) / elapsed
          const days = used !== null && limit.per === "month" ? daysToLimit(used, limit.limit, pace) : null
          return (
            <TableRow key={limit.key}>
              <TableCell>
                <div className="flex flex-col">
                  <span>{limit.label}</span>
                  <span className="text-xs text-muted-foreground">{limit.per === "month" ? "Each month" : "Held now"}</span>
                </div>
              </TableCell>
              <TableCell className="text-right tabular-nums">{used === null ? <span className="text-muted-foreground">{note ?? "Not measured"}</span> : amount(used, limit.unit)}</TableCell>
              <TableCell className="text-right tabular-nums text-muted-foreground">{amount(limit.limit, limit.unit)}</TableCell>
              <TableCell>{f && <UsageBar share={f.share} state={f.state} />}</TableCell>
              <TableCell className={cn("text-right tabular-nums", f && (f.state === "near" || f.state === "over") && "text-destructive")}>{f ? formatShare(f.share) : ""}</TableCell>
              <TableCell className="text-right text-sm text-muted-foreground">
                <div className="flex flex-col">
                  <span>{paceLabel(limit, used, days, left)}</span>
                  {used !== null && used > 0 && limit.per === "month" && <span className="text-xs">{amount(used + pace * left, limit.unit)} by the end</span>}
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function paceLabel(limit: Limit, used: number | null, days: number | null, left: number): string {
  if (used === null) return ""
  if (limit.per === "total") return "Grows with the data"
  if (days === 0) return "Reached"
  if (days === null) return "Nothing used yet"
  if (days > 3650) return "Not in sight"
  if (days > left) return "Not this month"
  return `In ${days} day${days === 1 ? "" : "s"}`
}

function daysLeftInMonth(now = new Date()): number {
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  return Math.ceil((end - now.getTime()) / 86_400_000)
}

function ServiceSection({ service, rows, reason, elapsed, left = daysLeftInMonth(), children }: { service: Service; rows: Row[]; reason?: string; elapsed: number; left?: number; children?: React.ReactNode }) {
  return (
    <Section
      id={service.key}
      title={service.name}
      description={service.atLimit}
      actions={
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <a href={service.dashboard} target="_blank" rel="noreferrer">
              Usage page
            </a>
          </Button>
          <Button asChild size="sm" variant="ghost">
            <a href={service.pricing} target="_blank" rel="noreferrer">
              Pricing
            </a>
          </Button>
        </div>
      }
    >
      <Card>
        <CardContent className="flex flex-col gap-4">
          {reason && <p className="text-sm text-muted-foreground">{reason}</p>}
          <MeasureTable rows={rows} elapsed={elapsed} left={left} />
          {children}
        </CardContent>
      </Card>
    </Section>
  )
}

// ---------------------------------------------------------------- the readings, as rows

const limitsOf = (key: Service["key"]) => SERVICES[key].limits
const unmeasured = (key: Service["key"], note?: string): Row[] => limitsOf(key).map((limit) => ({ limit, used: null, note }))

function supabaseRows(r: Awaited<ReturnType<typeof loadSupabaseUsage>>): Row[] {
  if (!r.ok) return unmeasured("supabase")
  const v = r.value
  const known: Record<string, number> = { database: v.databaseBytes, storage: v.storageBytes, mau: v.monthlyActiveUsers }
  return limitsOf("supabase").map((limit) => ({ limit, used: known[limit.key] ?? null, note: "On Supabase's page" }))
}

/** The plan whose allowances the page shows: the team's own */
const vercelPlan = (r: Reading<VercelUsage>): Service => (r.ok && r.value.plan === "pro" ? VERCEL_PRO : SERVICES.vercel)

function vercelRows(r: Reading<VercelUsage>): Row[] {
  if (!r.ok) return unmeasured("vercel")
  return vercelPlan(r).limits.map((limit) => ({ limit, used: r.value.used[limit.key] ?? null, perDay: r.value.perDay[limit.key], note: "On Vercel's page" }))
}

function postHogRows(r: Awaited<ReturnType<typeof loadPostHogPlanUsage>>): Row[] {
  if (!r.ok) return unmeasured("posthog")
  const v = r.value as { events: number; recordings: number; exceptions: number }
  const known: Record<string, number> = { events: v.events, recordings: v.recordings, exceptions: v.exceptions }
  return limitsOf("posthog").map((limit) => ({ limit, used: known[limit.key] ?? null }))
}

function loopsRows(r: Awaited<ReturnType<typeof loadLoopsUsage>>): Row[] {
  return limitsOf("loops").map((limit) =>
    limit.key === "contacts" && r.ok ? { limit, used: r.value.newsletter + r.value.gameAlerts } : { limit, used: null, note: "On Loops' page" },
  )
}

type SanityProjects = Awaited<ReturnType<typeof loadSanityUsage>>

/** Sanity's allowance is per project: the page shows, for each measure, the fullest project. */
function sanityRows(r: SanityProjects): Row[] {
  if (!r.ok) return unmeasured("sanity")
  return limitsOf("sanity").map((limit) => {
    const values = r.value.filter((p) => p.usage).map((p) => ({ name: p.name, used: Number(p.usage![limit.key] ?? 0) }))
    if (values.length === 0) return { limit, used: null }
    const top = values.reduce((a, b) => (b.used > a.used ? b : a))
    return { limit, used: top.used, note: top.name }
  })
}

function SanityProjectsTable({ reading }: { reading: SanityProjects }) {
  if (!reading.ok) return null
  const limits = limitsOf("sanity")
  const read = reading.value.filter((p) => p.usage)
  const unread = reading.value.filter((p) => !p.usage)
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">Each project has its own allowance; the table above shows the fullest project for each measure. Every project:</p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Project</TableHead>
            {limits.map((l) => (
              <TableHead key={l.key} className="text-right">
                {l.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {read.map((p) => (
            <TableRow key={p.key}>
              <TableCell>
                <div className="flex flex-col">
                  <span>{p.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{p.projectId}</span>
                </div>
              </TableCell>
              {limits.map((l) => {
                  const used = Number(p.usage![l.key] ?? 0)
                  const f = fill(used, l.limit)
                  return (
                    <TableCell key={l.key} className="text-right tabular-nums">
                      <span>{amount(used, l.unit)}</span>
                      <span className={cn("ml-2 text-xs", f.state === "near" || f.state === "over" ? "text-destructive" : f.state === "watch" ? "text-piece-gold" : "text-muted-foreground")}>{formatShare(f.share)}</span>
                    </TableCell>
                  )
                })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {unread.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Not read ({unread.map((p) => p.name).join(", ")}): {[...new Set(unread.map((p) => p.reason))].join("; ")}. A project is read with its own write token.
        </p>
      )}
    </div>
  )
}

export async function UsagePage({ games }: { games: readonly GameEntry[] }) {
  const now = new Date()
  const elapsed = monthDays(now)
  const [supabase, sanity, posthog, vercel, loops] = await Promise.all([loadSupabaseUsage(), loadSanityUsage(games), loadPostHogPlanUsage(), loadVercelUsage(), loadLoopsUsage()])
  const why = (r: { ok: boolean; reason?: string }) => (r.ok ? undefined : `Not read: ${r.reason}`)
  const items = [
    { service: vercelPlan(vercel), rows: vercelRows(vercel), reason: why(vercel as Reading<unknown>) },
    { service: SERVICES.supabase, rows: supabaseRows(supabase), reason: why(supabase) },
    { service: SERVICES.sanity, rows: sanityRows(sanity), reason: why(sanity) },
    { service: SERVICES.posthog, rows: postHogRows(posthog), reason: why(posthog as Reading<unknown>) },
    { service: SERVICES.loops, rows: loopsRows(loops), reason: why(loops) },
  ]
  const [v, s, sa, ph, lo] = items
  const DAY_MS = 86_400_000
  const cycle = vercel.ok ? { elapsed: Math.max(1 / 24, (now.getTime() - vercel.value.start) / DAY_MS), left: Math.ceil((vercel.value.end - now.getTime()) / DAY_MS) } : { elapsed, left: daysLeftInMonth(now) }
  const users = supabase.ok ? supabase.value.users : null
  return (
    <PlatformFrame games={games} page="usage">
      <div className="flex flex-col gap-10">
        <Overview items={items} />
        <p className="-mt-6 text-xs text-muted-foreground">
          Day {Math.floor(elapsed)} of the month · allowances of {CHECKED_ON}
        </p>
        <ServiceSection service={v.service} rows={v.rows} reason={v.reason} elapsed={cycle.elapsed} left={cycle.left}>
          {vercel.ok && (
            <p className="text-xs text-muted-foreground">
              Counted since {DAY.format(vercel.value.start)}, starts again on {DAY.format(vercel.value.end)}. The forecast of the requests and the transfer follows the last three complete days.
            </p>
          )}
        </ServiceSection>
        <ServiceSection service={s.service} rows={s.rows} reason={s.reason} elapsed={elapsed}>
          <p className="text-xs text-muted-foreground">
            Egress and Realtime are only counted by Supabase itself: open its usage page for them.{users !== null && ` ${NUM.format(users)} accounts in all.`}
          </p>
        </ServiceSection>
        <ServiceSection service={sa.service} rows={sa.rows} reason={sa.reason} elapsed={elapsed}>
          <SanityProjectsTable reading={sanity} />
        </ServiceSection>
        <ServiceSection service={ph.service} rows={ph.rows} reason={ph.reason} elapsed={elapsed}>
          <p className="text-xs text-muted-foreground">Every event of the project this month, the owner’s and the previews’ included: PostHog bills them all.</p>
        </ServiceSection>
        <ServiceSection service={lo.service} rows={lo.rows} reason={lo.reason} elapsed={elapsed}>
          <p className="text-xs text-muted-foreground">
            Contacts: the members on the newsletter and those waiting for a game’s launch e-mail, from our database. Guests who asked for a launch e-mail live in Loops only, and
            Loops has no API for its counts: open its page for the e-mails sent.
          </p>
        </ServiceSection>
      </div>
    </PlatformFrame>
  )
}
