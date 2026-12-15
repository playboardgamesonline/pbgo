// When people play in their own local time: the time zone of a visitor is the one PostHog reads from their address (`$geoip_time_zone`),
// so a player in Manila who plays at 8 pm counts at 20:00, not at the hour of Paris. Pure: the server reads the rows (`server/posthog.ts`).

/** One row read from PostHog: the people at a board in one hour (its start, in seconds since 1970, UTC), one time zone and one country. */
export type LocalRow = { at: number; tz: string | null; country: string | null; people: number }

/** The people at a board now, in one time zone and one country. */
export type NowRow = { tz: string | null; country: string | null; people: number }

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

const formats = new Map<string, Intl.DateTimeFormat | null>()

/** The formatter of a time zone, or null for a name the runtime does not know. */
function formatOf(tz: string): Intl.DateTimeFormat | null {
  if (!formats.has(tz)) {
    try {
      formats.set(tz, new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }))
    } catch {
      formats.set(tz, null)
    }
  }
  return formats.get(tz)!
}

/** The day of the week (Monday 0) and the hour of an instant in a time zone, or null when the zone is unknown. */
export function localTime(at: number, tz: string): { day: number; hour: number; minute: number } | null {
  const format = formatOf(tz)
  if (!format) return null
  const parts = Object.fromEntries(format.formatToParts(new Date(at)).map((p) => [p.type, p.value]))
  const day = WEEKDAYS.indexOf(parts.weekday as (typeof WEEKDAYS)[number])
  if (day < 0) return null
  return { day, hour: Number(parts.hour) % 24, minute: Number(parts.minute) }
}

/** The people at a board on each day of the week (Monday first) and hour, each in their own local time: `cells[day][hour]`. */
export function localHeatmapOf(rows: readonly LocalRow[]): number[][] {
  const cells = WEEKDAYS.map(() => Array.from({ length: 24 }, () => 0))
  for (const r of rows) {
    if (!r.tz || r.people <= 0) continue
    const local = localTime(r.at * 1000, r.tz)
    if (local) cells[local.day]![local.hour]! += r.people
  }
  return cells
}

const names = new Intl.DisplayNames(["en"], { type: "region" })

/** "Philippines" for "PH"; the code itself when the runtime has no name for it, "Unknown" with none. */
export function countryName(code: string | null): string {
  if (!code) return "Unknown"
  try {
    return names.of(code.toUpperCase()) ?? code
  } catch {
    return code
  }
}

export type CountryHours = {
  country: string
  name: string
  /** The time zone most of its players are in */
  tz: string | null
  /** People-hours at a board in the period */
  people: number
  /** The three hours in a row, in local time, with the most people at a board: their first hour (0 to 23) */
  peak: number | null
  /** People at a board at each local hour, 0 to 23 */
  hours: number[]
}

/** The countries the players are in, the busiest first, each with its local hours of play and its peak of three hours. */
export function countryHoursOf(rows: readonly LocalRow[], limit = 8): CountryHours[] {
  const byCountry = new Map<string, { hours: number[]; people: number; zones: Map<string, number> }>()
  for (const r of rows) {
    if (!r.tz || r.people <= 0) continue
    const local = localTime(r.at * 1000, r.tz)
    if (!local) continue
    const key = r.country ?? ""
    const entry = byCountry.get(key) ?? { hours: Array.from({ length: 24 }, () => 0), people: 0, zones: new Map<string, number>() }
    entry.hours[local.hour]! += r.people
    entry.people += r.people
    entry.zones.set(r.tz, (entry.zones.get(r.tz) ?? 0) + r.people)
    byCountry.set(key, entry)
  }
  return [...byCountry]
    .map(([country, e]) => ({
      country,
      name: countryName(country || null),
      tz: [...e.zones].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      people: e.people,
      peak: peakOf(e.hours),
      hours: e.hours,
    }))
    .sort((a, b) => b.people - a.people || a.name.localeCompare(b.name))
    .slice(0, limit)
}

/** The first hour of the three hours in a row (round the clock) with the most, or null when all are empty. */
export function peakOf(hours: readonly number[]): number | null {
  let best = -1
  let at: number | null = null
  for (let h = 0; h < 24; h++) {
    const sum = hours[h]! + hours[(h + 1) % 24]! + hours[(h + 2) % 24]!
    if (sum > best) {
      best = sum
      at = h
    }
  }
  return best > 0 ? at : null
}

/** "19:00–22:00" for a peak that starts at 19. */
export const peakLabel = (start: number) => `${String(start).padStart(2, "0")}:00–${String((start + 3) % 24).padStart(2, "0")}:00`

export type PlayingNow = { country: string; name: string; tz: string; people: number; clock: string }

/** The people at a board now, by country and time zone, with the time it is there now ("20:14"), the most people first. */
export function playingNowOf(rows: readonly NowRow[], now: number): PlayingNow[] {
  const out: PlayingNow[] = []
  for (const r of rows) {
    if (!r.tz || r.people <= 0) continue
    const local = localTime(now, r.tz)
    if (!local) continue
    out.push({ country: r.country ?? "", name: countryName(r.country), tz: r.tz, people: r.people, clock: `${String(local.hour).padStart(2, "0")}:${String(local.minute).padStart(2, "0")}` })
  }
  return out.sort((a, b) => b.people - a.people || a.name.localeCompare(b.name))
}
