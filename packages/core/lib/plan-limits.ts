/**
 * The limits of the free plans of the services the platform runs on, as their pricing pages said on 2026-12-13, for the gamemaster's
 * Usage page (`/gamemaster/usage`): what each measure is, its allowance and when it starts again. A limit that a service changes is
 * changed here, with its date. Pure, for the tests.
 */

export type Unit = "bytes" | "count" | "hours" | "usd"

export type Limit = {
  key: string
  label: string
  limit: number
  unit: Unit
  /** "month": counted over the month (or a rolling 30 days); "total": what is held now */
  per: "month" | "total"
}

export type Service = {
  key: "vercel" | "supabase" | "sanity" | "posthog" | "loops"
  name: string
  plan: string
  /** What the next plan costs, as the pricing page says it */
  next: string
  pricing: string
  dashboard: string
  /** What happens at the limit, in one line */
  atLimit: string
  limits: Limit[]
}

const GB = 1024 ** 3
const MB = 1024 ** 2

export const CHECKED_ON = "2026-12-13"

const TB = 1024 ** 4

/**
 * Vercel's Pro plan, which the page shows instead of the Hobby one when the team's plan says so (read on 2026-12-30). The CDN has an allowance of its own; the rest (builds, functions, storage) has none and is billed by use, out of the credit of the plan, then on the invoice.
 * The counts start again with the billing cycle, not on the 1st.
 */
export const VERCEL_PRO: Service = {
  key: "vercel",
  name: "Vercel",
  plan: "Pro",
  next: "The next tier of the CDN, $20 a month for 10 million requests",
  pricing: "https://vercel.com/docs/pricing",
  dashboard: "https://vercel.com/playboardgamesonline/~/usage",
  atLimit: "Nothing stops. Past the CDN requests or the transfer, this cycle costs no more and the next one starts on the next tier of the CDN. Past the credit, what is used is added to the invoice.",
  limits: [
    { key: "cdnRequests", label: "CDN requests", limit: 1_000_000, unit: "count", per: "month" },
    { key: "fastDataTransfer", label: "Fast Data Transfer", limit: TB, unit: "bytes", per: "month" },
    { key: "credit", label: "Usage credit (builds, functions, storage)", limit: 20, unit: "usd", per: "month" },
  ],
}

export const SERVICES: Record<Service["key"], Service> = {
  vercel: {
    key: "vercel",
    name: "Vercel",
    plan: "Hobby",
    next: "Pro, $20 a month per seat",
    pricing: "https://vercel.com/docs/plans/hobby",
    dashboard: "https://vercel.com/playboardgamesonline/~/usage",
    atLimit: "The project is paused until 30 days have passed. Hobby is for non-commercial use only.",
    limits: [
      { key: "cdnRequests", label: "CDN requests", limit: 1_000_000, unit: "count", per: "month" },
      { key: "fastDataTransfer", label: "Fast Data Transfer", limit: 100 * GB, unit: "bytes", per: "month" },
      { key: "fastOriginTransfer", label: "Fast Origin Transfer", limit: 10 * GB, unit: "bytes", per: "month" },
      { key: "functionInvocations", label: "Function invocations", limit: 1_000_000, unit: "count", per: "month" },
      { key: "activeCpu", label: "Active CPU", limit: 4, unit: "hours", per: "month" },
      { key: "provisionedMemory", label: "Provisioned memory (GB-hours)", limit: 360, unit: "hours", per: "month" },
      { key: "imageTransformations", label: "Image transformations", limit: 5_000, unit: "count", per: "month" },
    ],
  },
  supabase: {
    key: "supabase",
    name: "Supabase",
    plan: "Free",
    next: "Pro, $25 a month",
    pricing: "https://supabase.com/pricing",
    dashboard: "https://supabase.com/dashboard/project/_/settings/billing/usage",
    atLimit: "Past the database size the project turns read-only; a free project pauses after a week with no activity.",
    limits: [
      { key: "database", label: "Database size", limit: 500 * MB, unit: "bytes", per: "total" },
      { key: "storage", label: "File storage", limit: 1 * GB, unit: "bytes", per: "total" },
      { key: "mau", label: "Monthly active users", limit: 50_000, unit: "count", per: "month" },
      { key: "egress", label: "Egress", limit: 5 * GB, unit: "bytes", per: "month" },
      { key: "realtimeMessages", label: "Realtime messages", limit: 2_000_000, unit: "count", per: "month" },
      { key: "realtimeConnections", label: "Realtime peak connections", limit: 200, unit: "count", per: "total" },
    ],
  },
  sanity: {
    key: "sanity",
    name: "Sanity",
    plan: "Free, per project",
    next: "Growth, $15 a month per seat",
    pricing: "https://www.sanity.io/pricing",
    dashboard: "https://www.sanity.io/manage",
    atLimit: "Each project has its own allowance: past it, the project's API asks for an upgrade.",
    limits: [
      { key: "documents", label: "Documents", limit: 10_000, unit: "count", per: "total" },
      { key: "apirequests", label: "API requests", limit: 250_000, unit: "count", per: "month" },
      { key: "apicdnrequests", label: "API CDN requests", limit: 1_000_000, unit: "count", per: "month" },
      { key: "bandwidth", label: "Bandwidth", limit: 100 * GB, unit: "bytes", per: "month" },
      { key: "assets", label: "Assets", limit: 100 * GB, unit: "bytes", per: "total" },
    ],
  },
  posthog: {
    key: "posthog",
    name: "PostHog",
    plan: "Free",
    next: "Pay as you go past the free allowance",
    pricing: "https://posthog.com/pricing",
    dashboard: "https://eu.posthog.com/organization/billing",
    atLimit: "With no card on file PostHog stops taking events past the allowance until the next month.",
    limits: [
      { key: "events", label: "Analytics events", limit: 1_000_000, unit: "count", per: "month" },
      { key: "recordings", label: "Session recordings", limit: 5_000, unit: "count", per: "month" },
      { key: "exceptions", label: "Exceptions", limit: 100_000, unit: "count", per: "month" },
    ],
  },
  loops: {
    key: "loops",
    name: "Loops",
    plan: "Free",
    next: "From $49 a month",
    pricing: "https://loops.so/pricing",
    dashboard: "https://app.loops.so/settings?page=billing",
    atLimit: "4,000 e-mails in any 30 days, to the first 1,000 subscribed contacts; past them, sending stops until the window frees up.",
    limits: [
      { key: "contacts", label: "Subscribed contacts", limit: 1_000, unit: "count", per: "total" },
      { key: "sends", label: "E-mails sent (30 days)", limit: 4_000, unit: "count", per: "month" },
    ],
  },
}

/** How full a measure is, from 0, and its state: fine under 50%, watch from 50%, near from 80%, over at 100%. */
export function fill(used: number, limit: number): { share: number; state: "fine" | "watch" | "near" | "over" } {
  const share = limit > 0 ? used / limit : 0
  return { share, state: share >= 1 ? "over" : share >= 0.8 ? "near" : share >= 0.5 ? "watch" : "fine" }
}

/**
 * When a monthly measure would reach its limit at the pace of `perDay`, as a number of days from now; null when nothing is used.
 */
export function daysToLimit(used: number, limit: number, perDay: number): number | null {
  if (used >= limit) return 0
  if (used <= 0 || perDay <= 0) return null
  return Math.ceil((limit - used) / perDay)
}

/** A measure written in its unit: "1.2 GB", "16 MB", "1,702", "3.4 h". */
export function amount(value: number, unit: Unit): string {
  if (unit === "hours") return `${value < 10 ? value.toFixed(1) : Math.round(value)} h`
  if (unit === "usd") return `$${value.toFixed(2)}`
  if (unit === "count") return Math.round(value).toLocaleString("en-GB")
  const steps = ["B", "KB", "MB", "GB", "TB"]
  let v = value
  let i = 0
  while (v >= 1024 && i < steps.length - 1) {
    v /= 1024
    i++
  }
  return `${v < 10 && i > 0 ? v.toFixed(1) : Math.round(v)} ${steps[i]}`
}
