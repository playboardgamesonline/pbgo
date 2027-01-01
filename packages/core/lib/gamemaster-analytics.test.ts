import { describe, expect, it } from "vitest"
import { activityOf, bucketsOf, cohortWeeks, stepOf, change, cohortsOf, countIn, gamesOf, heatmapOf, loyaltyOf, overviewOf, parisHour, parisWeekday, tableSizesOf, withoutTests, type ResultIn, type Rows } from "./gamemaster-analytics"

const NOW = Date.parse("2026-12-13T12:00:00Z")
const H = 3600_000
const D = 24 * H
const at = (msAgo: number) => new Date(NOW - msAgo).toISOString()

const result = (msAgo: number, game: string, seats: (string | null)[], durationS = 600, extra: Partial<ResultIn> = {}): ResultIn => ({
  game,
  finishedAt: at(msAgo),
  durationS,
  players: seats.length,
  ranked: false,
  pace: null,
  endReason: "finished",
  seats,
  ...extra,
})

const rows: Rows = {
  results: [
    result(2 * H, "trio", ["a", "b", null]),
    result(5 * H, "trio", ["a", "c"], 1200),
    result(20 * H, "skyjo", ["b", null, null, null], 1800, { ranked: true }),
    result(30 * H, "trio", ["a", "b"]),
    result(3 * H, "trio", ["a", "b"], 300, { endReason: "abandoned" }),
  ],
  starts: [
    { game: "trio", startedAt: at(6 * H), memberIds: ["a"] },
    { game: "hanabi", startedAt: at(1 * H), memberIds: [] },
    { game: "trio", startedAt: at(40 * H), memberIds: [] },
  ],
  signups: [
    { userId: "a", createdAt: at(10 * D) },
    { userId: "b", createdAt: at(2 * H) },
    { userId: "c", createdAt: at(26 * H) },
  ],
}

const day = { hours: 24 }

describe("buckets", () => {
  it("cuts 24 hours into hours and longer periods into days, the last ending now", () => {
    expect(bucketsOf(day, NOW)).toHaveLength(24)
    expect(bucketsOf({ hours: 7 * 24 }, NOW)).toHaveLength(7)
    expect(bucketsOf(day, NOW).at(-1)!.end).toBe(NOW)
  })
  it("cuts a period longer than the chart draws by day into weeks, its first hours in", () => {
    const hours = 73 * 24 + 5
    expect(bucketsOf({ hours }, NOW)).toHaveLength(74)
    const weeks = bucketsOf({ hours }, NOW, 31)
    expect([stepOf(bucketsOf(day, NOW)), stepOf(bucketsOf({ hours }, NOW)), stepOf(weeks)]).toEqual(["hour", "day", "week"])
    expect(weeks).toHaveLength(11)
    expect(weeks[0]!.start).toBeLessThanOrEqual(NOW - hours * H)
  })
  it("follows every week of sign-ups of a long period, eight at the least", () => {
    expect(cohortWeeks(NOW - D, NOW)).toBe(8)
    expect(cohortWeeks(NOW - 73 * D, NOW)).toBe(12)
  })
  it("counts a time in the bucket it ends in", () => {
    const b = bucketsOf(day, NOW)
    expect(countIn(b, [NOW, NOW - 30 * 60_000, NOW - H, NOW - 25 * H]).at(-1)).toBe(2)
  })
})

describe("the key figures", () => {
  const o = overviewOf(rows, day, NOW)
  it("counts the finished games of the period and the one before, never the abandoned ones", () => {
    expect(o.gamesFinished.value).toBe(3)
    expect(o.gamesFinished.previous).toBe(1)
    expect(o.gamesFinished.series.reduce((a, b) => a + b)).toBe(3)
  })
  it("counts a member once and every guest seat with no name", () => {
    expect(o.players.value).toBe(3 + 4)
  })
  it("counts a guest once by their nickname", () => {
    const two = [1, 2].map((h) => ({ ...rows.results[0]!, finishedAt: new Date(NOW - h * H).toISOString(), endReason: "finished", seats: [null, null], who: ["guest:zoe", "guest:max"] }))
    expect(overviewOf({ ...rows, results: two }, day, NOW).players.value).toBe(2)
  })
  it("adds the time of each player", () => {
    expect(o.playerHours.value).toBeCloseTo((600 * 3 + 1200 * 2 + 1800 * 4) / 3600)
  })
  it("counts the sign-ups and the starts", () => {
    expect(o.newMembers).toMatchObject({ value: 1, previous: 1 })
    expect(o.gamesStarted).toMatchObject({ value: 2, previous: 1 })
  })
  it("compares with the period before", () => {
    expect(change(3, 1)).toBe(200)
    expect(change(1, 2)).toBe(-50)
    expect(change(2, 0)).toBeNull()
    expect(change(0, 0)).toBe(0)
  })
})

describe("the games", () => {
  it("lists every game played or begun, the most played first", () => {
    const g = gamesOf(rows, day, NOW)
    expect(g.map((r) => r.game)).toEqual(["trio", "skyjo", "hanabi"])
    expect(g[0]).toMatchObject({ finished: 2, previous: 1, started: 1, seats: 5, meanPlayers: 2.5 })
    expect(g[1]).toMatchObject({ ranked: 1 })
  })
})

describe("the activity", () => {
  it("has a point for each bucket", () => {
    const a = activityOf(rows, day, NOW)
    expect(a).toHaveLength(24)
    expect(a.reduce((n, p) => n + p.games, 0)).toBe(3)
    expect(a.reduce((n, p) => n + p.signups, 0)).toBe(1)
  })
})

describe("when and how many", () => {
  it("places a game at the hour it began, in Paris", () => {
    expect(parisHour("2026-12-13T12:00:00Z")).toBe(13)
    expect(parisWeekday("2026-12-13T12:00:00Z")).toBe(6)
    const cells = heatmapOf([result(0, "trio", ["a"], 3600)], NOW - D, NOW + 1)
    expect(cells[6]![12]).toBe(1)
  })
  it("counts the games at each size", () => {
    expect(tableSizesOf(rows.results, NOW - D, NOW)).toEqual([
      { players: 2, games: 1 },
      { players: 3, games: 1 },
      { players: 4, games: 1 },
    ])
  })
  it("bands the members by games played", () => {
    expect(loyaltyOf(rows.results, NOW - 2 * D, NOW)).toEqual([
      { label: "1 game", members: 1 },
      { label: "2–3", members: 2 },
      { label: "4–9", members: 0 },
      { label: "10+", members: 0 },
    ])
  })
})

describe("coming back", () => {
  it("follows each week of sign-ups", () => {
    const c = cohortsOf(rows, 3, NOW)
    expect(c).toHaveLength(3)
    expect(c.at(-1)!.weeks).toEqual([1, null, null])
    expect(c[1]!.size).toBe(1)
    expect(c[1]!.weeks[1]).toBe(1)
  })
})

describe("the owner's tests", () => {
  it("leaves out the tables the owner played alone and their sign-ups", () => {
    const r = withoutTests(rows, new Set(["a"]))
    expect(r.results).toHaveLength(5)
    expect(r.starts).toHaveLength(2)
    expect(r.signups.map((s) => s.userId)).toEqual(["b", "c"])
  })
})
