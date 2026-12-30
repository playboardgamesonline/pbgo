import "server-only"
import type { GameEntry } from "../lib/binding"
import { isProjectId, writeTokenName } from "../sanity/env"
import { loadPostHogUsage, posthogConfigured } from "./posthog"
import { supabaseAdmin } from "./supabase"

/**
 * What the services of the platform say of their use, for the gamemaster's Usage page (`/gamemaster/usage`), beside the limits of their
 * free plans (`lib/plan-limits.ts`). Each service is read on its own and says why when it cannot be: a missing key, a migration not
 * applied, an API that refused. The answers are kept half an hour in memory: none of them moves fast, and the APIs limit how often they
 * are asked.
 */

export type Reading<T> = { ok: true; value: T; at: string } | { ok: false; reason: string }

const cache = new Map<string, { until: number; value: Promise<unknown> }>()

function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now()
  const hit = cache.get(key)
  if (hit && hit.until > now) return hit.value as Promise<T>
  const value = load()
  cache.set(key, { until: now + ttlMs, value })
  value.catch(() => cache.delete(key))
  return value
}

const TTL = 30 * 60_000

async function reading<T>(key: string, load: () => Promise<T>): Promise<Reading<T>> {
  try {
    const value = await cached(key, TTL, load)
    return { ok: true, value, at: new Date().toISOString() }
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) }
  }
}

// ---------------------------------------------------------------- Supabase

export type SupabaseUsage = { databaseBytes: number; storageBytes: number; storageObjects: number; monthlyActiveUsers: number; users: number }

export const loadSupabaseUsage = () =>
  reading("supabase", async (): Promise<SupabaseUsage> => {
    const { data, error } = await supabaseAdmin().rpc("gamemaster_usage")
    if (error) throw new Error(error.code === "PGRST202" ? "Migration 0033 is not applied yet (pnpm setup-env)." : error.message)
    const row = (Array.isArray(data) ? data[0] : data) as Record<string, number | string> | undefined
    const n = (k: string) => Number(row?.[k] ?? 0)
    return { databaseBytes: n("database_bytes"), storageBytes: n("storage_bytes"), storageObjects: n("storage_objects"), monthlyActiveUsers: n("monthly_active_users"), users: n("users") }
  })

// ---------------------------------------------------------------- Sanity

export type SanityProjectUsage = {
  /** The game's slug, or "platform" for the hub's own project */
  key: string
  name: string
  projectId: string
  usage: Record<string, number> | null
  reason?: string
}

/** The platform's own Sanity project (`@pbgo/catalog`'s `PLATFORM_PROJECT_ID`), which core does not import. */
const PLATFORM_PROJECT = { key: "platform", name: "Platform (hub catalog)", projectId: "mhgqs6fe", token: "SANITY_API_WRITE_TOKEN_PLATFORM" }

/** The use of every Sanity project this month, each read with its own write token (the platform's and every game's that has a project). */
export const loadSanityUsage = (games: readonly GameEntry[]) =>
  reading("sanity", async (): Promise<SanityProjectUsage[]> => {
    const projects = [
      PLATFORM_PROJECT,
      ...games.filter((g) => isProjectId(g.sanityProjectId)).map((g) => ({ key: g.slug, name: g.name, projectId: g.sanityProjectId as string, token: writeTokenName(g.slug) })),
    ]
    return Promise.all(
      projects.map(async ({ key, name, projectId, token }): Promise<SanityProjectUsage> => {
        const secret = process.env[token]?.trim()
        if (!secret) return { key, name, projectId, usage: null, reason: `${token} is missing` }
        try {
          const response = await fetch(`https://api.sanity.io/vX/usage/project/${projectId}/snapshot`, {
            headers: { Authorization: `Bearer ${secret}` },
            cache: "no-store",
            signal: AbortSignal.timeout(10_000),
          })
          if (!response.ok) return { key, name, projectId, usage: null, reason: `Sanity answered ${response.status}` }
          const body = (await response.json()) as { usage?: Record<string, number> }
          return { key, name, projectId, usage: body.usage ?? {} }
        } catch (error) {
          return { key, name, projectId, usage: null, reason: error instanceof Error ? error.message : String(error) }
        }
      }),
    )
  })

// ---------------------------------------------------------------- PostHog

export const loadPostHogPlanUsage = () => (posthogConfigured() ? reading("posthog", loadPostHogUsage) : Promise.resolve<Reading<never>>({ ok: false, reason: "POSTHOG_PERSONAL_API_KEY and POSTHOG_PROJECT_ID are not set." }))

// ---------------------------------------------------------------- Vercel

/** The team that owns the project `pbgo`. */
const VERCEL_TEAM = process.env.VERCEL_TEAM_ID?.trim() || "team_ea695M96zlB4WNtTibQPKL68"

export type VercelUsage = {
  plan: string | null
  /** When the counts started and when they start again, in ms: the billing cycle of a paid plan, else the month (UTC) */
  start: number
  end: number
  /** What was used since the start, by the key of its limit (`lib/plan-limits.ts`); a measure the API does not give is left out. */
  used: Partial<Record<string, number>>
  /** What a day uses now, by the same keys: the mean of the last complete days, which the days before a change of the site do not weigh on */
  perDay: Partial<Record<string, number>>
}

/** The numbers of one day of Vercel's usage of requests (`GET /v2/usage?type=requests`, what the dashboard's Usage page reads). */
type VercelDay = { date?: string } & Partial<Record<string, unknown>>

/**
 * The team's plan and what it used since its billing cycle began (Pro), or since the 1st, UTC (Hobby, which has none), as Vercel's usage API counts it (`VERCEL_TOKEN`, the token of
 * `server/vercel.ts`, scoped to the team). The billing records (`/v1/billing/charges`) have nothing for a Hobby team ("Costs not found"),
 * so the usage API is read: the edge requests, the data transfer (in and out), the invocations and the GB-hours of the functions.
 * Active CPU, Fast Origin Transfer and the image transformations are not in it: the page says so, with Vercel's own usage page.
 */
export const loadVercelUsage = () => {
  const token = process.env.VERCEL_TOKEN?.trim()
  if (!token) return Promise.resolve<Reading<never>>({ ok: false, reason: "VERCEL_TOKEN is not set." })
  return reading("vercel", async (): Promise<VercelUsage> => {
    const headers = { Authorization: `Bearer ${token}` }
    const to = new Date()
    const team = await fetch(`https://api.vercel.com/v2/teams/${VERCEL_TEAM}`, { headers, cache: "no-store", signal: AbortSignal.timeout(10_000) })
    const billing = team.ok ? ((await team.json()) as { billing?: VercelBilling }).billing : undefined
    const { start, end } = vercelWindow(billing, to)
    const [usage, credit] = await Promise.all([
      fetch(`https://api.vercel.com/v2/usage?teamId=${VERCEL_TEAM}&type=requests&from=${new Date(start).toISOString()}&to=${to.toISOString()}`, { headers, cache: "no-store", signal: AbortSignal.timeout(20_000) }),
      billing?.plan === "pro" ? creditUsed(headers) : null,
    ])
    if (!usage.ok) throw new Error(`Vercel answered ${usage.status}`)
    const days = ((await usage.json()) as { data?: VercelDay[] }).data ?? []
    return { plan: billing?.plan ?? null, start, end, used: { ...vercelMonth(days), ...(credit === null ? {} : { credit }) }, perDay: vercelPace(days, to) }
  })
}

/** What was used of the Pro plan's credit since the cycle began, in dollars, as `vercel billing usage` reads it; null when it cannot be read, which the page says. */
async function creditUsed(headers: Record<string, string>): Promise<number | null> {
  try {
    const response = await fetch(`https://api.vercel.com/v1/invoices/pre-commitment-usage?teamId=${VERCEL_TEAM}`, { headers, cache: "no-store", signal: AbortSignal.timeout(10_000) })
    if (!response.ok) return null
    const ledger = ((await response.json()) as { creditLedgers?: { currency?: string; total?: number; remaining?: number }[] }).creditLedgers?.find((l) => l.currency === "USD")
    return typeof ledger?.total === "number" && typeof ledger.remaining === "number" ? ledger.total - ledger.remaining : null
  } catch {
    return null
  }
}

/** How many complete days the pace is read from */
const PACE_DAYS = 3

/** What a day uses now: the mean of the last complete days (UTC), the day in course left out. Nothing before the first one is over. */
export function vercelPace(days: VercelDay[], now: Date): VercelUsage["perDay"] {
  const today = now.toISOString().slice(0, 10)
  const last = days
    .filter((d) => d.date && d.date.slice(0, 10) < today)
    .sort((a, b) => a.date!.localeCompare(b.date!))
    .slice(-PACE_DAYS)
  if (last.length === 0) return {}
  return Object.fromEntries(Object.entries(vercelMonth(last)).map(([key, sum]) => [key, (sum ?? 0) / last.length]))
}

type VercelBilling = { plan?: string; period?: { start?: number; end?: number } | null }

/** The window that Vercel counts over: the billing cycle of the Pro plan, else the month (UTC). */
export function vercelWindow(billing: VercelBilling | undefined, now: Date): { start: number; end: number } {
  const { start, end } = billing?.period ?? {}
  if (billing?.plan === "pro" && start && end && start < now.getTime() && now.getTime() < end) return { start, end }
  return { start: Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1), end: Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) }
}

/** The days of Vercel's usage added up into the measures of its limits. */
export function vercelMonth(days: VercelDay[]): VercelUsage["used"] {
  const sum = (...keys: string[]) => days.reduce((n, d) => n + keys.reduce((m, k) => m + (Number(d[k]) || 0), 0), 0)
  return {
    cdnRequests: sum("request_hit_count", "request_miss_count"),
    fastDataTransfer: sum("bandwidth_outgoing_bytes", "bandwidth_incoming_bytes"),
    functionInvocations: sum("function_invocation_successful_count", "function_invocation_error_count", "function_invocation_timeout_count", "function_invocation_throttle_count"),
    provisionedMemory: sum("function_execution_successful_gb_hours", "function_execution_error_gb_hours", "function_execution_timeout_gb_hours"),
  }
}

// ---------------------------------------------------------------- Loops

export type LoopsUsage = { newsletter: number; gameAlerts: number }

/** What the database knows of the contacts of Loops: the members subscribed to the newsletter and those who asked for a game's launch e-mail. Loops has no API for its counts. */
export const loadLoopsUsage = () =>
  reading("loops", async (): Promise<LoopsUsage> => {
    const db = supabaseAdmin()
    const [newsletter, alerts] = await Promise.all([
      db.from("marketing_consents").select("user_id", { count: "exact", head: true }).is("withdrawn_at", null),
      db.from("game_alerts").select("user_id", { count: "exact", head: true }).is("withdrawn_at", null).is("notified_at", null),
    ])
    if (newsletter.error) throw new Error(newsletter.error.message)
    return { newsletter: newsletter.count ?? 0, gameAlerts: alerts.error ? 0 : (alerts.count ?? 0) }
  })
