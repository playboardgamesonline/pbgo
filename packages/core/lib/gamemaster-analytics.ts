import { isTestTable, parisDay, type Period } from "./gamemaster-stats"

/**
 * The figures of the platform's dashboard in the gamemaster (`/gamemaster`), worked out from the rows of the database: the key figures of
 * a period beside those of the period before it, the activity over time, every game's row, when the games are played, the sizes of the
 * tables and how the members come back. Pure (no I/O) for the tests; `server/analytics.ts` reads the rows.
 */

export type ResultIn = {
  game: string
  finishedAt: string
  durationS: number | null
  players: number
  ranked: boolean
  pace: string | null
  endReason: string
  /** The accounts that sat at it, null for a guest's seat */
  seats: (string | null)[]
  /** Who sat at each seat, to tell the players apart: the account of a member, else the nickname of a guest (`playerKey` of `game-compare.ts`), null when the seat has neither */
  who?: (string | null)[]
}

export type StartIn = { game: string; startedAt: string; memberIds: string[] }

export type SignupIn = { userId: string; createdAt: string }

export type Rows = { results: ResultIn[]; starts: StartIn[]; signups: SignupIn[] }

const HOUR = 3600_000
const DAY = 24 * HOUR

/** The rows without the owner's own accounts and the tables they tried alone (`isTestTable`). */
export function withoutTests(rows: Rows, hidden: ReadonlySet<string>): Rows {
  return {
    results: rows.results.filter((r) => !isTestTable(r.seats, hidden)),
    starts: rows.starts.filter((s) => !isTestTable(s.memberIds, hidden)),
    signups: rows.signups.filter((s) => !hidden.has(s.userId.toLowerCase())),
  }
}

// ---------------------------------------------------------------- Buckets of time

const PARIS_HOUR = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" })
const PARIS_WEEKDAY = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short" })
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

/** The hour of an instant in Paris, 0 to 23. */
export const parisHour = (at: number | string | Date) => Number(PARIS_HOUR.format(new Date(at))) % 24

/** The day of the week of an instant in Paris, Monday 0 to Sunday 6. */
export const parisWeekday = (at: number | string | Date) => WEEKDAYS.indexOf(PARIS_WEEKDAY.format(new Date(at)) as (typeof WEEKDAYS)[number])

export type Bucket = { key: string; start: number; end: number }

/** How many days a chart draws one by one, and how many the small columns of a game's card have the room for: a longer period is drawn in weeks. */
export const CHART_DAYS = 92
export const CARD_DAYS = 31

/**
 * The buckets a period is drawn in, oldest first: hours for 24 h, days up to `most` of them, weeks for longer, the last one ending now.
 * An hour bucket is the hour that ends at the same minute as now, so that the 24 of them are the 24 hours of the period exactly.
 */
export function bucketsOf(period: Pick<Period, "hours">, now: number, most = CHART_DAYS): Bucket[] {
  const size = period.hours <= 24 ? HOUR : period.hours <= most * 24 ? DAY : 7 * DAY
  // Up, so that the first of all time, which is no whole number of days, is in
  const count = Math.ceil((period.hours * HOUR) / size)
  return Array.from({ length: count }, (_, i) => {
    const end = now - (count - 1 - i) * size
    return { key: String(end), start: end - size, end }
  })
}

/** How long the buckets of a period are. */
export const stepOf = (buckets: readonly Bucket[]) => {
  const size = buckets.length ? buckets[0]!.end - buckets[0]!.start : DAY
  return size === HOUR ? "hour" : size === DAY ? "day" : "week"
}

/** How many of `times` fall in each bucket, in their order (a time at a bucket's start belongs to the bucket before it). */
export function countIn(buckets: Bucket[], times: Iterable<number>): number[] {
  const counts = buckets.map(() => 0)
  if (!buckets.length) return counts
  const first = buckets[0]!.start
  const size = buckets[0]!.end - buckets[0]!.start
  for (const t of times) {
    const i = Math.ceil((t - first) / size) - 1
    if (i >= 0 && i < buckets.length) counts[i]!++
  }
  return counts
}

// ---------------------------------------------------------------- Key figures

export type Figure = {
  value: number
  /** The same figure over the period just before */
  previous: number
  /** The figure in each bucket of the period, for a sparkline */
  series: number[]
}

/** The change from `previous` to `value` in percent, null when there is nothing to compare with. */
export const change = (value: number, previous: number): number | null => (previous > 0 ? Math.round(((value - previous) / previous) * 100) : value > 0 ? null : 0)

export type Overview = {
  gamesFinished: Figure
  /** The time people spent at a table: each game's length times its players, in hours */
  playerHours: Figure
  /** Different people who finished a game: a member by their account, a guest by their nickname (`who`), a seat that says neither for itself */
  players: Figure
  newMembers: Figure
  /** The tables that began (still in the database: a table everybody left is deleted) */
  gamesStarted: Figure
  /** The mean length of a game, in seconds (null when none ended) */
  meanDurationS: { value: number | null; previous: number | null }
}

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)
const mean = (list: number[]) => (list.length ? sum(list) / list.length : null)

function playersOf(results: ResultIn[]) {
  const people = new Set<string>()
  let unknown = 0
  for (const r of results)
    for (const s of r.who ?? r.seats) {
      if (s === null) unknown++
      else people.add(s)
    }
  return people.size + unknown
}

const finishedIn = (results: ResultIn[], from: number, to: number) =>
  results.filter((r) => {
    const t = Date.parse(r.finishedAt)
    return r.endReason === "finished" && t > from && t <= to
  })

/** The key figures of the period that ends at `now`, each beside the period before it. */
export function overviewOf(rows: Rows, period: Pick<Period, "hours">, now: number): Overview {
  const span = period.hours * HOUR
  const buckets = bucketsOf(period, now)
  const current = finishedIn(rows.results, now - span, now)
  const before = finishedIn(rows.results, now - 2 * span, now - span)
  const hoursOf = (list: ResultIn[]) => sum(list.map((r) => ((r.durationS ?? 0) * r.players) / 3600))
  const signupTimes = rows.signups.map((s) => Date.parse(s.createdAt))
  const startTimes = rows.starts.map((s) => Date.parse(s.startedAt))
  const inSpan = (times: number[], from: number, to: number) => times.filter((t) => t > from && t <= to).length
  const perBucket = (list: ResultIn[], value: (r: ResultIn[]) => number) =>
    buckets.map((b) => value(list.filter((r) => Date.parse(r.finishedAt) > b.start && Date.parse(r.finishedAt) <= b.end)))
  const durations = (list: ResultIn[]) => list.flatMap((r) => (r.durationS === null ? [] : [r.durationS]))

  return {
    gamesFinished: { value: current.length, previous: before.length, series: countIn(buckets, current.map((r) => Date.parse(r.finishedAt))) },
    playerHours: { value: hoursOf(current), previous: hoursOf(before), series: perBucket(current, hoursOf) },
    players: { value: playersOf(current), previous: playersOf(before), series: perBucket(current, playersOf) },
    newMembers: { value: inSpan(signupTimes, now - span, now), previous: inSpan(signupTimes, now - 2 * span, now - span), series: countIn(buckets, signupTimes) },
    gamesStarted: { value: inSpan(startTimes, now - span, now), previous: inSpan(startTimes, now - 2 * span, now - span), series: countIn(buckets, startTimes) },
    meanDurationS: { value: mean(durations(current)), previous: mean(durations(before)) },
  }
}

// ---------------------------------------------------------------- Activity

export type ActivityPoint = { at: number; games: number; players: number; signups: number }

/** Games finished, players at them and sign-ups in each bucket of the period. */
export function activityOf(rows: Rows, period: Pick<Period, "hours">, now: number): ActivityPoint[] {
  const buckets = bucketsOf(period, now)
  const games = countIn(buckets, finishedIn(rows.results, now - period.hours * HOUR, now).map((r) => Date.parse(r.finishedAt)))
  const players = buckets.map((b) => playersOf(finishedIn(rows.results, b.start, b.end)))
  const signups = countIn(
    buckets,
    rows.signups.map((s) => Date.parse(s.createdAt)),
  )
  return buckets.map((b, i) => ({ at: b.end, games: games[i]!, players: players[i]!, signups: signups[i]! }))
}

// ---------------------------------------------------------------- Games

export type GameRow = {
  game: string
  finished: number
  previous: number
  started: number
  /** Seats at its games (a member twice at two games counts twice) */
  seats: number
  playerHours: number
  meanDurationS: number | null
  meanPlayers: number | null
  ranked: number
  /** Games finished in each bucket of the period */
  series: number[]
}

/** Every game that was played or begun in the period (or the one before), the most played first. */
export function gamesOf(rows: Rows, period: Pick<Period, "hours">, now: number): GameRow[] {
  const span = period.hours * HOUR
  const buckets = bucketsOf(period, now, CARD_DAYS)
  const current = finishedIn(rows.results, now - span, now)
  const before = finishedIn(rows.results, now - 2 * span, now - span)
  const slugs = new Set([...current, ...before].map((r) => r.game))
  for (const s of rows.starts) if (Date.parse(s.startedAt) > now - span) slugs.add(s.game)
  return [...slugs]
    .map((game) => {
      const mine = current.filter((r) => r.game === game)
      return {
        game,
        finished: mine.length,
        previous: before.filter((r) => r.game === game).length,
        started: rows.starts.filter((s) => s.game === game && Date.parse(s.startedAt) > now - span && Date.parse(s.startedAt) <= now).length,
        seats: sum(mine.map((r) => r.seats.length)),
        playerHours: sum(mine.map((r) => ((r.durationS ?? 0) * r.players) / 3600)),
        meanDurationS: mean(mine.flatMap((r) => (r.durationS === null ? [] : [r.durationS]))),
        meanPlayers: mean(mine.map((r) => r.players)),
        ranked: mine.filter((r) => r.ranked).length,
        series: countIn(
          buckets,
          mine.map((r) => Date.parse(r.finishedAt)),
        ),
      }
    })
    .sort((a, b) => b.finished - a.finished || b.started - a.started || a.game.localeCompare(b.game))
}

// ---------------------------------------------------------------- When, and how many

/** Games begun on each day of the week (Monday first) and hour (Paris), from their end minus their length: `cells[day][hour]`. */
export function heatmapOf(results: ResultIn[], from: number, to: number): number[][] {
  const cells = WEEKDAYS.map(() => Array.from({ length: 24 }, () => 0))
  for (const r of results) {
    const end = Date.parse(r.finishedAt)
    if (r.endReason !== "finished" || end <= from || end > to) continue
    const begin = end - (r.durationS ?? 0) * 1000
    const day = parisWeekday(begin)
    if (day >= 0) cells[day]![parisHour(begin)]!++
  }
  return cells
}

export const WEEKDAY_LABELS = WEEKDAYS

/** How many games were played at each number of players, the fewest first. */
export function tableSizesOf(results: ResultIn[], from: number, to: number): { players: number; games: number }[] {
  const counts = new Map<number, number>()
  for (const r of finishedIn(results, from, to)) counts.set(r.players, (counts.get(r.players) ?? 0) + 1)
  return [...counts].sort((a, b) => a[0] - b[0]).map(([players, games]) => ({ players, games }))
}

/** The members who finished a game in the period, by how many they finished: 1, 2–3, 4–9, 10 or more. */
export function loyaltyOf(results: ResultIn[], from: number, to: number): { label: string; members: number }[] {
  const games = new Map<string, number>()
  for (const r of finishedIn(results, from, to)) for (const s of r.seats) if (s !== null) games.set(s, (games.get(s) ?? 0) + 1)
  const bands = [
    { label: "1 game", min: 1, max: 1 },
    { label: "2–3", min: 2, max: 3 },
    { label: "4–9", min: 4, max: 9 },
    { label: "10+", min: 10, max: Infinity },
  ]
  return bands.map((b) => ({ label: b.label, members: [...games.values()].filter((n) => n >= b.min && n <= b.max).length }))
}

// ---------------------------------------------------------------- Coming back

export type Cohort = {
  /** The Monday that starts the week the members signed up in (Paris), `YYYY-MM-DD` */
  week: string
  size: number
  /** For each week since, from the week they signed up: the share (0 to 1) of them who finished a game in it; null for a week to come */
  weeks: (number | null)[]
}

const mondayOf = (at: number) => {
  const day = parisWeekday(at)
  return parisDay(at - day * DAY)
}

/** How many weeks of sign-ups a period follows: eight, or all of them since `from` when it is longer. */
export const cohortWeeks = (from: number, now: number) => Math.max(8, Math.ceil((now - from) / (7 * DAY)) + 1)

/** The members of each of the last `count` weeks of sign-ups and how many of them played in each week after it. */
export function cohortsOf(rows: Rows, count: number, now: number): Cohort[] {
  const thisMonday = Date.parse(`${mondayOf(now)}T12:00:00Z`)
  const weekOf = (at: number) => Math.floor((Date.parse(`${mondayOf(at)}T12:00:00Z`) - thisMonday) / (7 * DAY) + 0.5)
  const played = new Map<string, Set<number>>()
  for (const r of rows.results) {
    if (r.endReason !== "finished") continue
    const w = weekOf(Date.parse(r.finishedAt))
    for (const s of r.seats) if (s !== null) (played.get(s) ?? played.set(s, new Set()).get(s)!).add(w)
  }
  const cohorts: Cohort[] = []
  for (let back = count - 1; back >= 0; back--) {
    const members = rows.signups.filter((s) => weekOf(Date.parse(s.createdAt)) === -back)
    const weeks = Array.from({ length: count }, (_, k) => {
      if (k > back) return null
      if (!members.length) return 0
      return members.filter((m) => played.get(m.userId)?.has(-back + k)).length / members.length
    })
    cohorts.push({ week: parisDay(thisMonday - back * 7 * DAY), size: members.length, weeks })
  }
  return cohorts
}
