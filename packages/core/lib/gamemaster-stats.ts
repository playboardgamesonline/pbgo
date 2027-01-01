/**
 * The pure rules of the platform's dashboard in the gamemaster (`/gamemaster`): the periods it reads, the days of its charts, which
 * game a page of the site belongs to, and which tables are the owner's own tests. No I/O, for the tests.
 */

/** The first day of the site's figures: PostHog has counted since then, and the first member and game of the database came after. */
export const FIRST_DAY = "2026-10-20T00:00:00+02:00"

/** The periods of the dashboard, each a rolling window that ends now (24 h is the last 24 hours, not "today"); All time goes back to `FIRST_DAY`, so its length is `periodOf`'s to say. */
export const PERIODS = [
  { key: "24h", label: "24 h", long: "Last 24 hours", hours: 24 },
  { key: "7d", label: "7 days", long: "Last 7 days", hours: 7 * 24 },
  { key: "30d", label: "30 days", long: "Last 30 days", hours: 30 * 24 },
  { key: "all", label: "All time", long: "All time", hours: null },
] as const

export type PeriodKey = (typeof PERIODS)[number]["key"]
export type Period = { key: PeriodKey; label: string; long: string; hours: number }

/** Whether there is a period before this one to compare with: none came before all time. */
export const hasBefore = (period: Pick<Period, "key">) => period.key !== "all"

/** The period of `?period=`, the page's own (`fallback`, 24 h) when it names none of them. */
export function periodOf(value: unknown, fallback: PeriodKey = "24h", now = new Date()): Period {
  const p = PERIODS.find((p) => p.key === value) ?? PERIODS.find((p) => p.key === fallback)!
  return { ...p, hours: p.hours ?? Math.ceil((now.getTime() - Date.parse(FIRST_DAY)) / 3600_000) }
}

const PARIS_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" })

/** The day of an instant in Paris, the owner's, as `YYYY-MM-DD`. */
export const parisDay = (at: string | number | Date): string => PARIS_DAY.format(new Date(at))

/** The `count` days that end with the day of `now`, oldest first, as `YYYY-MM-DD` in Paris. */
export function lastDays(count: number, now: Date): string[] {
  const days: string[] = []
  // Noon steps back a day at a time whatever the change of the clocks: one day each, never two the same
  for (let i = count - 1; i >= 0; i--) days.push(parisDay(now.getTime() - i * 24 * 3600_000))
  return [...new Set(days)]
}

/** How many of `items` fall on each of `days` (their day in Paris), in the order of `days`. */
export function perDay(days: string[], items: Iterable<string>): { date: string; value: number }[] {
  const counts = new Map(days.map((d) => [d, 0]))
  for (const at of items) {
    const day = parisDay(at)
    if (counts.has(day)) counts.set(day, counts.get(day)! + 1)
  }
  return days.map((date) => ({ date, value: counts.get(date) ?? 0 }))
}

/**
 * The game a page of the site belongs to, from its path: `/game/<slug>`, `/fr/game/<slug>` (any language of the hub), `/<slug>` and everything under it (its
 * board, `/<slug>/game/:code`), when `<slug>` is one of `slugs`. Null for a page of the platform (the hub, an account page…).
 */
export function gameOfPath(path: string | null | undefined, slugs: readonly string[]): string | null {
  if (!path) return null
  const parts = path.split(/[?#]/, 1)[0].split("/").filter(Boolean)
  const slug = parts[0] === "game" ? parts[1] : /^[a-z]{2}$/.test(parts[0] ?? "") && parts[1] === "game" && parts[2] !== ":code" ? parts[2] : parts[0]
  return slug && slugs.includes(slug) ? slug : null
}

/** The member ids of `GAMEMASTER_HIDDEN_MEMBERS`: the owner's own accounts, which the dashboard leaves out (comma or space separated). */
export function parseHiddenMembers(value: string | undefined): ReadonlySet<string> {
  return new Set(
    (value ?? "")
      .split(/[\s,]+/)
      .map((id) => id.trim().toLowerCase())
      .filter(Boolean),
  )
}

/**
 * A table is a test of the owner's when one of their accounts sat at it and no other member did: the owner tries a game with their
 * accounts and guest tabs. A table where a real member sat counts, the owner with it or not, and so does a table of guests alone.
 */
export function isTestTable(memberIds: readonly (string | null | undefined)[], hidden: ReadonlySet<string>): boolean {
  if (hidden.size === 0) return false
  const members = memberIds.filter((id): id is string => !!id).map((id) => id.toLowerCase())
  return members.some((id) => hidden.has(id)) && members.every((id) => hidden.has(id))
}

/** `part` of `whole` as a whole percentage, null when there is no whole. */
export const percent = (part: number, whole: number): number | null => (whole > 0 ? Math.round((part / whole) * 100) : null)

/** "12 min", "1 h 05", "45 s": a length of time short enough for a cell. */
export function duration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—"
  const s = Math.round(seconds)
  if (s < 60) return `${s} s`
  const minutes = Math.round(s / 60)
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`
}
