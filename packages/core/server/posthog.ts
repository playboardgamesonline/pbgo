import "server-only"
import { CONFIG } from "@pbgo/analytics/config"
import { gameOfPath } from "../lib/gamemaster-stats"

/**
 * The gamemaster's reads of PostHog (`/gamemaster`): visitors, pages, the events of the games and the searches, and the errors of the
 * browser, every game together. HogQL through PostHog's query API with a personal API key that may only read
 * (`POSTHOG_PERSONAL_API_KEY`, scope `query:read`) and the project's id (`POSTHOG_PROJECT_ID`); without both, nothing is asked and
 * the dashboard says so. Every query applies the project's filter of test accounts (`filterTestAccounts`): the owner's accounts and
 * every event that is not from production stay out, as on the dashboards of PostHog. The answers are kept a few minutes in memory: the
 * dashboard draws itself again every half minute, and PostHog limits how often its API is asked.
 */

const key = () => process.env.POSTHOG_PERSONAL_API_KEY?.trim() || null
const project = () => process.env.POSTHOG_PROJECT_ID?.trim() || null

export const posthogConfigured = () => key() !== null && project() !== null && /^\d+$/.test(project()!)

/** The PostHog app of the public key's region (`https://eu.posthog.com`): its API answers the queries. */
const apiHost = () => CONFIG?.uiHost ?? "https://eu.posthog.com"

const cache = new Map<string, { until: number; rows: Promise<unknown[][]> }>()

/** One HogQL query, its rows. `{filters}` in it is the project's filter of test accounts, which every query here must hold. */
async function hogql(query: string, ttlMs: number): Promise<unknown[][]> {
  const now = Date.now()
  const hit = cache.get(query)
  if (hit && hit.until > now) return hit.rows
  const rows = (async () => {
    const response = await fetch(`${apiHost()}/api/projects/${project()}/query/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: { kind: "HogQLQuery", query, filters: { filterTestAccounts: true } } }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) throw new Error(`PostHog answered ${response.status}`)
    const body = (await response.json()) as { results?: unknown[][] }
    return body.results ?? []
  })()
  cache.set(query, { until: now + ttlMs, rows })
  // A failure is not kept: the next drawing of the page asks again
  rows.catch(() => cache.delete(query))
  return rows
}

const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0)
const str = (v: unknown) => (typeof v === "string" && v !== "" ? v : null)

/** Visitors (people with an event) in the last five minutes. */
export async function loadLiveVisitors(): Promise<number> {
  const rows = await hogql("select count(distinct person_id) from events where timestamp > now() - interval 5 minute and {filters}", 30_000)
  return num(rows[0]?.[0])
}

export type GameEvents = { started: number; finished: number; abandoned: number }

export type PostHogPeriod = {
  visitors: number
  pageviews: number
  /** The events of the tables, by game: started, finished and the tables that everybody left before the end */
  games: Record<string, GameEvents>
  /** The Play searches: how many began, how many sat the visitor at a table, and the mean wait of those (seconds) */
  search: { started: number; matched: number; meanWaitS: number | null }
  /** The games to come whose page a visitor asked for ("Coming soon"), the most wanted first */
  wanted: { game: string; count: number }[]
  /** The pages of games most viewed, by game */
  gamePages: { game: string; views: number; visitors: number }[]
  /** The errors of the browser, the most frequent first, with the game of their page (null: a page of the platform) */
  errors: { game: string | null; path: string; type: string; message: string; count: number; people: number }[]
  /** Visitors per day, in Paris (`YYYY-MM-DD`) */
  visitorsPerDay: { date: string; value: number }[]
}

/** Why a table went: these say that it began and was left before its end. */
const ABANDONED = ["game_left", "ready_check_left", "nobody_ready"]

/** What PostHog says of the last `hours`, every game together; `slugs`, the games of the registry, put each page under its game. */
export async function loadPostHogPeriod(hours: number, slugs: readonly string[], trendDays: number): Promise<PostHogPeriod> {
  const window = `timestamp > now() - interval ${Math.round(hours)} hour`
  const ttl = 5 * 60_000
  const [traffic, events, pages, errors, daily] = await Promise.all([
    hogql(`select count(distinct person_id), count() from events where event = '$pageview' and ${window} and {filters}`, ttl),
    hogql(
      `select event, properties.game, properties.reason, count(), avg(toFloat(properties.wait_s)) from events where ${window} and event in ('game_started', 'game_finished', 'table_deleted', 'quick_play_started', 'quick_play_matched', 'game_wanted') and {filters} group by event, properties.game, properties.reason`,
      ttl,
    ),
    hogql(`select properties.$pathname, count(), count(distinct person_id) from events where event = '$pageview' and ${window} and {filters} group by properties.$pathname order by count() desc limit 500`, ttl),
    hogql(
      `select properties.$pathname, properties.$exception_types, properties.$exception_values, count(), count(distinct person_id) from events where event = '$exception' and ${window} and {filters} group by properties.$pathname, properties.$exception_types, properties.$exception_values order by count() desc limit 50`,
      ttl,
    ),
    hogql(
      `select toString(toDate(toTimeZone(timestamp, 'Europe/Paris'))), count(distinct person_id) from events where event = '$pageview' and timestamp > now() - interval ${trendDays} day and {filters} group by 1 order by 1`,
      15 * 60_000,
    ),
  ])

  const games: Record<string, GameEvents> = {}
  const game = (slug: string) => (games[slug] ??= { started: 0, finished: 0, abandoned: 0 })
  const search = { started: 0, matched: 0, meanWaitS: null as number | null }
  const wanted: PostHogPeriod["wanted"] = []
  for (const [event, slug, reason, count, wait] of events) {
    const g = str(slug)
    const n = num(count)
    if (event === "game_started" && g) game(g).started += n
    else if (event === "game_finished" && g) game(g).finished += n
    else if (event === "table_deleted" && g && ABANDONED.includes(String(reason))) game(g).abandoned += n
    else if (event === "quick_play_started") search.started += n
    else if (event === "quick_play_matched") {
      // The mean of the groups of matches, weighed by how many each holds
      const before = search.matched
      search.matched += n
      const mean = Number.isFinite(Number(wait)) && wait !== null ? Number(wait) : null
      if (mean !== null) search.meanWaitS = ((search.meanWaitS ?? 0) * before + mean * n) / search.matched
    } else if (event === "game_wanted" && g) wanted.push({ game: g, count: n })
  }

  const byGame = new Map<string, { views: number; visitors: number }>()
  for (const [path, views, visitors] of pages) {
    const g = gameOfPath(str(path), slugs)
    if (!g) continue
    const row = byGame.get(g) ?? { views: 0, visitors: 0 }
    row.views += num(views)
    // A visitor of two pages of a game is counted twice here: the most a game reached, short of a query per game
    row.visitors = Math.max(row.visitors, num(visitors))
    byGame.set(g, row)
  }

  const first = (list: unknown) => {
    try {
      const parsed = typeof list === "string" ? JSON.parse(list) : list
      return Array.isArray(parsed) ? String(parsed[0] ?? "") : String(parsed ?? "")
    } catch {
      return String(list ?? "")
    }
  }

  return {
    visitors: num(traffic[0]?.[0]),
    pageviews: num(traffic[0]?.[1]),
    games,
    search,
    wanted: wanted.sort((a, b) => b.count - a.count),
    gamePages: [...byGame].map(([g, r]) => ({ game: g, ...r })).sort((a, b) => b.views - a.views),
    errors: errors.map(([path, types, values, count, people]) => ({
      game: gameOfPath(str(path), slugs),
      path: str(path) ?? "—",
      type: first(types) || "Error",
      message: first(values),
      count: num(count),
      people: num(people),
    })),
    visitorsPerDay: daily.map(([date, value]) => ({ date: String(date), value: num(value) })),
  }
}
