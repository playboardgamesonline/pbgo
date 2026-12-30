import "server-only"
import type { LocalRow } from "../lib/local-hours"
import { type DirectoryPlayer, mergeDirectory } from "../lib/player-directory"
import { CONFIG } from "@pbgo/analytics/config"
import { SURVEYS, type SurveyName } from "@pbgo/analytics"
import { gameOfPath } from "../lib/gamemaster-stats"
import type { SearchOf } from "../lib/game-compare"
import { BOARD_PATH, FOLLOWED, type FunnelDef, funnelQuery, FUNNELS } from "../lib/posthog-funnels"
import type { SurveyAnswer, SurveyAsked } from "../lib/survey-scores"
import { type BoardSession, type RunFinish, type RunStart } from "../lib/table-runs"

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

const cache = new Map<string, { until: number; rows: Promise<unknown[]> }>()

/**
 * One HogQL query, its rows. `{filters}` in it is the project's filter of test accounts, which every query of the dashboard holds; a
 * query of the usage of the plan counts everything PostHog bills (`testAccounts`), and has no `{filters}`.
 */
const hogql = (query: string, ttlMs: number, { testAccounts = false } = {}): Promise<unknown[][]> =>
  ask<unknown[]>(`${testAccounts ? "all" : "real"}\u0000${query}`, { kind: "HogQLQuery", query, ...(testAccounts ? {} : { filters: { filterTestAccounts: true } }) }, ttlMs)

/** The queries in flight, and those that wait for one to end: the dashboard has some thirty, and PostHog refuses a crowd at once. */
const MAX_AT_ONCE = 8
let running = 0
const waiting: (() => void)[] = []

async function inTurn<T>(work: () => Promise<T>): Promise<T> {
  // The one that ends hands its place over, so `running` never counts more than the places there are
  if (running >= MAX_AT_ONCE) await new Promise<void>((go) => waiting.push(go))
  else running++
  try {
    return await work()
  } finally {
    const next = waiting.shift()
    if (next) next()
    else running--
  }
}

/** One query of any kind, its results, kept `ttlMs` under `id`. */
async function ask<Row>(id: string, query: Record<string, unknown>, ttlMs: number): Promise<Row[]> {
  const now = Date.now()
  const hit = cache.get(id)
  if (hit && hit.until > now) return hit.rows as Promise<Row[]>
  const rows = inTurn(async () => {
    const response = await fetch(`${apiHost()}/api/projects/${project()}/query/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) throw new Error(`PostHog answered ${response.status}`)
    const body = (await response.json()) as { results?: Row[] }
    return body.results ?? []
  })
  cache.set(id, { until: now + ttlMs, rows })
  // A failure is not kept: the next drawing of the page asks again
  rows.catch(() => cache.delete(id))
  return rows
}

const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0)
const str = (v: unknown) => (typeof v === "string" && v !== "" ? v : null)

/** Visitors (people with an event) in the last five minutes. */
export async function loadLiveVisitors(): Promise<number> {
  const rows = await hogql("select count(distinct person_id) from events where timestamp > now() - interval 5 minute and {filters}", 30_000)
  return num(rows[0]?.[0])
}

/** A page of a board, whose visitors are at a table: `/<slug>/game/:code` */
const AT_A_BOARD = `event = '$pageview' and ${BOARD_PATH}`

/** The people on the site now in one country (`$geoip_country_code`, null when PostHog could not place them), and how many of them are on a board. */
export type LiveCountry = { country: string | null; people: number; atBoard: number }

/**
 * The people with an event in the last five minutes, by the country PostHog reads from their address, the busiest first: members and
 * guests alike, whether or not they sit at a table. A board's address is `/<slug>/game/:code`.
 */
export async function loadLiveCountries(): Promise<LiveCountry[]> {
  const rows = await hogql(
    `select properties.$geoip_country_code, uniq(person_id), uniqIf(person_id, ${BOARD_PATH}) from events where timestamp > now() - interval 5 minute and {filters} group by 1 order by 2 desc limit 50`,
    30_000,
  )
  return rows.map(([country, people, atBoard]) => ({ country: str(country), people: num(people), atBoard: num(atBoard) }))
}

/**
 * The people at a board in each hour of the last 30 days, by the time zone and the country PostHog reads from their address: the
 * dashboard turns them into each player's own local hours (`lib/local-hours.ts`). The board's views are the browser's own, so they carry
 * the place; a game's events are the server's and do not.
 */
export async function loadLocalPlay(): Promise<LocalRow[]> {
  const rows = await hogql(
    `select toUnixTimestamp(toStartOfHour(timestamp)), properties.$geoip_time_zone, properties.$geoip_country_code, uniq(person_id) from events where ${AT_A_BOARD} and timestamp > now() - interval 30 day and {filters} group by 1, 2, 3 limit 50000`,
    10 * 60_000,
  )
  return rows.map(([at, tz, country, people]) => ({ at: num(at), tz: str(tz), country: str(country), people: num(people) }))
}

/**
 * Where the players at a table now are: for each seat id (the distinct id the server gives a player, `server/analytics.ts`), the time
 * zone and the country of the latest page that person opened in two days. The ids come from the database and are checked before they
 * reach the query.
 */
export async function loadSeatPlaces(seatIds: readonly string[]): Promise<Map<string, { tz: string | null; country: string | null }>> {
  const ids = [...new Set(seatIds)].filter((id) => /^[A-Za-z0-9_-]{1,128}$/.test(id)).slice(0, 300)
  if (ids.length === 0) return new Map()
  const rows = await hogql(
    `select pdi.distinct_id, argMax(e.properties.$geoip_time_zone, e.timestamp), argMax(e.properties.$geoip_country_code, e.timestamp) from events e join person_distinct_ids pdi on e.person_id = pdi.person_id where pdi.distinct_id in (${ids.map((id) => `'${id}'`).join(", ")}) and e.event = '$pageview' and e.timestamp > now() - interval 2 day and {filters} group by pdi.distinct_id`,
    60_000,
  )
  return new Map(rows.map(([id, tz, country]) => [String(id), { tz: str(tz), country: str(country) }]))
}

/** The events that put a person at a table */
const AT_A_TABLE = "event in ('game_started', 'game_finished', 'player_joined', 'game_created')"

/**
 * Every player PostHog knows since it began to name them (November 2026), members and guests: the people the server named with a
 * `player_type` (`server/analytics.ts`), with their first and latest action at a table, how many tables they sat at (opened or joined) and which games. The tables
 * of the database go after 30 days; these people stay. `hidden` are the owner's member ids, left out as everywhere in the gamemaster.
 */
export async function loadPlayerDirectory(hidden: ReadonlySet<string>): Promise<DirectoryPlayer[]> {
  const rows = await hogql(
    `select toString(p.id), p.properties.player_type, p.properties.username, p.properties.nickname, p.properties.member_id, p.properties.profile_url, p.properties.$geoip_country_code, toUnixTimestamp(a.f), toUnixTimestamp(a.l), a.tables, a.games, p.properties.$initial_referring_domain, p.properties.$initial_device_type from persons p join (select person_id, min(timestamp) f, max(timestamp) l, countIf(event in ('player_joined', 'game_created')) tables, groupUniqArray(toString(properties.game)) games from events where ${AT_A_TABLE} and {filters} group by person_id) a on a.person_id = p.id where p.properties.player_type in ('member', 'guest') limit 20000`,
    5 * 60_000,
  )
  const people = rows.flatMap(([id, kind, username, nickname, memberId, profileUrl, country, f, l, tables, games, cameFrom, device]) => {
    const member = str(memberId)
    if (member && hidden.has(member.toLowerCase())) return []
    const name = str(username) ?? str(nickname)
    if (!name) return []
    const player: DirectoryPlayer = {
      id: String(id),
      kind: kind === "member" ? "member" : "guest",
      name,
      profileUrl: kind === "member" ? str(profileUrl) : null,
      memberId: member,
      country: str(country),
      cameFrom: str(cameFrom),
      device: str(device),
      firstSeen: num(f) * 1000,
      lastSeen: num(l) * 1000,
      tables: num(tables),
      played: Array.isArray(games) ? games.filter((g): g is string => typeof g === "string" && g !== "") : [],
    }
    return [player]
  })
  return mergeDirectory(people)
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

/**
 * An error that is one: "ResizeObserver loop completed with undelivered notifications" is a notice browsers send as an error when a size is read again one frame later. Nothing stops and nothing is lost, and it hid the real ones.
 */
const REAL_ERROR = "event = '$exception' and not ifNull(toString(properties.$exception_values), '') like '%ResizeObserver loop%'"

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
      `select properties.$pathname, properties.$exception_types, properties.$exception_values, count(), count(distinct person_id) from events where ${REAL_ERROR} and ${window} and {filters} group by properties.$pathname, properties.$exception_types, properties.$exception_values order by count() desc limit 50`,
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

export type Insights = {
  visitors: { value: number; previous: number; series: number[] }
  pageviews: { value: number; previous: number }
  /** Where people first came from (the domain of the referring site of their first visit, `$direct` for none, null for those who did not accept the cookies), what country they are in and what device they use: the most first */
  sources: { domain: string | null; people: number }[]
  /** The countries, those with the most people on a board first */
  countries: { label: string; people: number; playing: number }[]
  devices: { label: string; people: number }[]
  /** Counts of what people did at the tables and on the site */
  actions: Record<string, number>
  /** How the Play searches ended, and the median wait of those that found a table and of those that gave up (seconds) */
  search: { started: number; matched: number; cancelled: number; left: number; medianWaitS: number | null; medianGiveUpS: number | null }
  /** The 75th percentile of the Web Vitals (LCP, INP, FCP in ms; CLS a score), null when none was measured */
  vitals: { lcp: number | null; inp: number | null; cls: number | null; fcp: number | null; samples: number }
}

const ACTIONS = ["chat_message_sent", "rematch_started", "invite_link_copied", "rules_opened", "friend_request_sent", "profile_viewed", "$rageclick", "$exception", "game_route_error", "takeover_completed", "public_table_clicked", "list_searched"]

const label = (v: unknown, empty: string) => {
  const s = str(v)
  return s ?? empty
}
const nullable = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v))

/**
 * What PostHog says of the period that ends now, beside the period before it where it compares: the visitors (and in each of `buckets`
 * buckets of `bucketS` seconds, the last ending now, for the chart), the steps of a visit, where people come from, what they do, how the
 * searches end and how fast the pages are.
 */
export async function loadInsights(hours: number, bucketS: number, buckets: number): Promise<Insights> {
  const h = Math.round(hours)
  const now = `timestamp > now() - interval ${h} hour`
  const ttl = 5 * 60_000
  const [traffic, series, sources, countries, devices, actions, search, gaveUp, vitals] = await Promise.all([
    hogql(
      `select uniqIf(person_id, ${now}), uniqIf(person_id, not(${now})), countIf(${now}), countIf(not(${now})) from events where event = '$pageview' and timestamp > now() - interval ${2 * h} hour and {filters}`,
      ttl,
    ),
    hogql(
      `select intDiv(dateDiff('second', timestamp, now()), ${bucketS}) as b, uniq(person_id) from events where event = '$pageview' and timestamp > now() - interval ${bucketS * buckets} second and {filters} group by b`,
      ttl,
    ),
    hogql(`select person.properties.$initial_referring_domain, uniq(person_id) from events where event = '$pageview' and ${now} and {filters} group by 1 order by 2 desc limit 200`, ttl),
    hogql(`select properties.$geoip_country_code, uniq(person_id), uniqIf(person_id, ${BOARD_PATH}) from events where event = '$pageview' and ${now} and {filters} group by 1 order by 3 desc, 2 desc limit 300`, ttl),
    hogql(`select properties.$device_type, uniq(person_id) from events where event = '$pageview' and ${now} and {filters} group by 1 order by 2 desc`, ttl),
    hogql(`select event, count() from events where ${now} and event in (${ACTIONS.map((e) => `'${e}'`).join(", ")}) and {filters} group by event`, ttl),
    hogql(
      `select event, count(), quantile(0.5)(toFloat(properties.wait_s)) from events where ${now} and event in ('quick_play_started', 'quick_play_matched', 'quick_play_cancelled', 'quick_play_page_left') and {filters} group by event`,
      ttl,
    ),
    hogql(`select quantile(0.5)(toFloat(properties.wait_s)) from events where ${now} and event in ('quick_play_cancelled', 'quick_play_page_left') and {filters}`, ttl),
    hogql(
      `select quantile(0.75)(toFloat(properties.$web_vitals_LCP_value)), quantile(0.75)(toFloat(properties.$web_vitals_INP_value)), quantile(0.75)(toFloat(properties.$web_vitals_CLS_value)), quantile(0.75)(toFloat(properties.$web_vitals_FCP_value)), count() from events where event = '$web_vitals' and ${now} and {filters}`,
      ttl,
    ),
  ])

  const perBucket = Array.from({ length: buckets }, () => 0)
  for (const [b, n] of series) {
    const back = num(b)
    if (back >= 0 && back < buckets) perBucket[buckets - 1 - back] = num(n)
  }
  const searches = new Map(search.map(([event, count, wait]) => [String(event), { count: num(count), wait: nullable(wait) }]))
  const people = (rows: unknown[][], empty: string) => rows.map(([v, n]) => ({ label: label(v, empty), people: num(n) }))
  const [lcp, inp, cls, fcp, samples] = vitals[0] ?? []

  return {
    visitors: { value: num(traffic[0]?.[0]), previous: num(traffic[0]?.[1]), series: perBucket },
    pageviews: { value: num(traffic[0]?.[2]), previous: num(traffic[0]?.[3]) },
    sources: sources.map(([domain, n]) => ({ domain: str(domain), people: num(n) })),
    countries: countries.map(([code, n, playing]) => ({ label: label(code, "Unknown"), people: num(n), playing: num(playing) })),
    devices: people(devices, "Unknown"),
    actions: Object.fromEntries(actions.map(([event, count]) => [String(event), num(count)])),
    search: {
      started: searches.get("quick_play_started")?.count ?? 0,
      matched: searches.get("quick_play_matched")?.count ?? 0,
      cancelled: searches.get("quick_play_cancelled")?.count ?? 0,
      left: searches.get("quick_play_page_left")?.count ?? 0,
      medianWaitS: searches.get("quick_play_matched")?.wait ?? null,
      medianGiveUpS: nullable(gaveUp[0]?.[0]),
    },
    vitals: { lcp: nullable(lcp), inp: nullable(inp), cls: nullable(cls), fcp: nullable(fcp), samples: num(samples) },
  }
}

export type PostHogUsage = { events: number; recordings: number; exceptions: number; since: string }

/** What PostHog counts against the free allowance since the start of the month (UTC): every event, the recordings and the exceptions, the owner's included. */
export async function loadPostHogUsage(): Promise<PostHogUsage> {
  const ttl = 30 * 60_000
  const [events, recordings] = await Promise.all([
    hogql(`select count(), countIf(event = '$exception') from events where timestamp >= toStartOfMonth(now())`, ttl, { testAccounts: true }),
    hogql(`select count(distinct session_id) from raw_session_replay_events where min_first_timestamp >= toStartOfMonth(now())`, ttl, { testAccounts: true }),
  ])
  const start = new Date()
  return { events: num(events[0]?.[0]), exceptions: num(events[0]?.[1]), recordings: num(recordings[0]?.[0]), since: new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1)).toISOString() }
}

/** The games that began in the last `hours` and in the `hours` before them, with their ends and, for the last `hours`, the sessions on their boards (`lib/table-runs.ts`). */
export type TableRunRows = { starts: RunStart[]; finishes: RunFinish[]; sessions: BoardSession[]; replays: { host: string; project: string } }

export async function loadTableRuns(hours: number): Promise<TableRunRows> {
  const h = Math.round(hours)
  const ttl = 5 * 60_000
  // The ends of the games of the last hours can come up to six hours after the end of the period before
  const twice = `timestamp > now() - interval ${2 * h} hour`
  const [starts, finishes, boards, recordings] = await Promise.all([
    hogql(`select toUnixTimestamp(timestamp), properties.game, properties.group, properties.players from events where event = 'game_started' and ${twice} and {filters} order by timestamp limit 5000`, ttl),
    hogql(`select toUnixTimestamp(timestamp), properties.game, properties.group from events where event = 'game_finished' and ${twice} and {filters} order by timestamp limit 10000`, ttl),
    hogql(
      `select $session_id, extract(properties.$pathname, '^/([a-z0-9-]+)/game/'), toUnixTimestamp(min(timestamp)), toUnixTimestamp(max(timestamp)), any(person.properties.username) from events where timestamp > now() - interval ${h + 1} hour and properties.$pathname like '/%/game/:code' and $session_id != '' and {filters} group by 1, 2 limit 10000`,
      ttl,
    ),
    hogql(`select session_id, toUnixTimestamp(min(min_first_timestamp)) from raw_session_replay_events where min_first_timestamp > now() - interval ${h + 2} hour group by session_id limit 20000`, ttl),
  ])
  const recorded = new Map(recordings.map(([id, from]) => [String(id), num(from)]))
  return {
    starts: starts.flatMap(([at, game, group, players]) => (str(game) ? [{ at: num(at), game: str(game)!, group: str(group), players: num(players) }] : [])),
    finishes: finishes.flatMap(([at, game, group]) => (str(game) ? [{ at: num(at), game: str(game)!, group: str(group) }] : [])),
    sessions: boards.flatMap(([id, game, first, last, name]) =>
      str(id) && str(game) ? [{ id: String(id), game: String(game), first: num(first), last: num(last), name: str(name), recordedFrom: recorded.get(String(id)) ?? null }] : [],
    ),
    replays: { host: apiHost(), project: project()! },
  }
}

/** What PostHog says of each game over `days`: the tables that began and ended, and the searches for it; and the searches of each hour of the day (Paris). */
export type GameSignals = { starts: RunStart[]; finishes: RunFinish[]; search: Map<string, SearchOf>; hours: SearchOf[] }

export async function loadGameSignals(days: number): Promise<GameSignals> {
  const window = `timestamp > now() - interval ${Math.round(days)} day`
  const ttl = 10 * 60_000
  const [starts, finishes, wanted, matched, byHour] = await Promise.all([
    hogql(`select toUnixTimestamp(timestamp), properties.game, properties.group, properties.players from events where event = 'game_started' and ${window} and {filters} order by timestamp limit 20000`, ttl),
    hogql(`select toUnixTimestamp(timestamp), properties.game, properties.group from events where event = 'game_finished' and ${window} and {filters} order by timestamp limit 50000`, ttl),
    // A search for three games is a search for each of them
    hogql(`select arrayJoin(JSONExtractArrayRaw(properties, 'games')), count() from events where event = 'quick_play_started' and ${window} and {filters} group by 1 limit 500`, ttl),
    hogql(`select properties.game, count() from events where event = 'quick_play_matched' and ${window} and {filters} group by 1 limit 500`, ttl),
    hogql(`select toHour(toTimeZone(timestamp, 'Europe/Paris')), countIf(event = 'quick_play_started'), countIf(event = 'quick_play_matched') from events where event in ('quick_play_started', 'quick_play_matched') and ${window} and {filters} group by 1`, ttl),
  ])
  const search = new Map<string, SearchOf>()
  const of = (slug: string) => search.get(slug) ?? search.set(slug, { searches: 0, matched: 0 }).get(slug)!
  for (const [game, n] of wanted) {
    const slug = str(game)?.replaceAll('"', "")
    if (slug) of(slug).searches += num(n)
  }
  for (const [game, n] of matched) if (str(game)) of(str(game)!).matched += num(n)
  const hours = Array.from({ length: 24 }, (): SearchOf => ({ searches: 0, matched: 0 }))
  for (const [hour, s, m] of byHour) if (hours[num(hour)]) hours[num(hour)] = { searches: num(s), matched: num(m) }
  return {
    starts: starts.flatMap(([at, game, group, players]) => (str(game) ? [{ at: num(at), game: str(game)!, group: str(group), players: num(players) }] : [])),
    finishes: finishes.flatMap(([at, game, group]) => (str(game) ? [{ at: num(at), game: str(game)!, group: str(group) }] : [])),
    search,
    hours,
  }
}

/** A page where visits begin: how many began there and, of those that can be followed (`FOLLOWED`), how many tried to play and reached a board. */
export type EntryPage = { path: string; visits: number; followed: number; tried: number; began: number }

/** The pages where the visits of the last `hours` began, the most first. A board is not one: a visitor who refused the cookies has a new visit at each load of a page, and a board is always loaded anew. */
export async function loadEntryPages(hours: number): Promise<EntryPage[]> {
  const rows = await hogql(
    `select entry, count(), countIf(followed), countIf(followed and tried), countIf(followed and began) from (select $session_id as id, any(session.$entry_pathname) as entry, max(event = '$pageview' and ${FOLLOWED}) as followed, max(event in ('player_joined', 'game_created', 'quick_play_started')) as tried, max(${AT_A_BOARD}) as began from events where timestamp > now() - interval ${Math.round(hours)} hour and event in ('$pageview', 'player_joined', 'game_created', 'quick_play_started') and $session_id != '' and {filters} group by id) where entry != '' and not match(entry, '^/[^/]+/game/:code') group by entry order by count() desc limit 12`,
    5 * 60_000,
  )
  return rows.flatMap(([path, visits, followed, tried, began]) => (str(path) ? [{ path: str(path)!, visits: num(visits), followed: num(followed), tried: num(tried), began: num(began) }] : []))
}

export type FunnelResult = { def: FunnelDef; steps: { label: string; count: number; medianS: number | null }[] }

/** The funnels of the platform (`lib/posthog-funnels.ts`) over the last `hours`, as PostHog's own insights count them. */
export async function loadFunnels(hours: number): Promise<FunnelResult[]> {
  const from = hours <= 24 ? `-${Math.round(hours)}h` : `-${Math.round(hours / 24)}d`
  return Promise.all(
    FUNNELS.map(async (def) => {
      const rows = await ask<{ count?: unknown; median_conversion_time?: unknown }>(`funnel\u0000${def.key}\u0000${from}`, funnelQuery(def, from), 5 * 60_000)
      return { def, steps: def.steps.map((s, i) => ({ label: s.label, count: num(rows[i]?.count), medianS: nullable(rows[i]?.median_conversion_time) })) }
    }),
  )
}

export type SurveyRows = { answers: SurveyAnswer[]; asked: SurveyAsked[] }

/** Every answer to the site's surveys since they began (December 2026), and how many times each came up: too few for a period. An answer is sent twice (the mark, then the whole), under one submission; its name is that of the person PostHog knows, so only of somebody who accepted the cookies. */
export async function loadSurveys(): Promise<SurveyRows> {
  const nameOf = new Map(Object.entries(SURVEYS).map(([name, s]) => [s.id as string, name as SurveyName]))
  const ids = [...nameOf.keys()].map((id) => `'${id}'`).join(", ")
  const comment = `coalesce(${Object.values(SURVEYS).map((s) => `properties.\`$survey_response_${s.comment.id}\``).join(", ")})`
  const ttl = 5 * 60_000
  const [sent, shown] = await Promise.all([
    hogql(
      `select survey, game, argMax(mark, at), max(words), toUnixTimestamp(max(at)), argMax(players, at), argMax(ranked, at), argMax(member, at), argMax(username, at), argMax(account, at) from (select properties.$survey_id as survey, properties.game as game, properties.$survey_submission_id as submission, properties.rating as mark, properties.players as players, toString(properties.ranked) as ranked, toString(properties.member) as member, person.properties.username as username, person.properties.member_id as account, ${comment} as words, timestamp as at from events where event = 'survey sent' and properties.$survey_id in (${ids}) and {filters}) group by survey, game, submission order by max(at) desc limit 20000`,
      ttl,
    ),
    hogql(`select properties.$survey_id, properties.game, count() from events where event = 'survey shown' and properties.$survey_id in (${ids}) and {filters} group by 1, 2 limit 1000`, ttl),
  ])
  return {
    answers: sent.flatMap(([id, game, rating, words, at, players, ranked, member, username, account]) => {
      const survey = nameOf.get(String(id))
      return survey ? [{ survey, game: str(game), rating: num(rating), comment: str(words), at: num(at) * 1000, table: survey === "session-rating" ? { players: num(players), ranked: ranked === "true", member: member === "true" } : null, who: str(username) ? { name: str(username)!, memberId: str(account) } : null }] : []
    }),
    asked: shown.flatMap(([id, game, n]) => {
      const survey = nameOf.get(String(id))
      return survey ? [{ survey, game: str(game), asked: num(n) }] : []
    }),
  }
}
