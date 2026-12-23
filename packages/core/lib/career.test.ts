import { describe, expect, it } from "vitest"
import { ACTIVITY_WEEKS, activityOf, bestStreakOf, careerOf, partnersOf, type MemberSeat, type TableSeat } from "./career"

const NOW = new Date("2026-12-23T10:00:00Z") // a Wednesday
const seat = (id: string, finishedAt: string, outcome: MemberSeat["outcome"], place: number | null = null, seconds: number | null = 600): MemberSeat => ({ id, finishedAt, outcome, place, seconds })
const other = (gameId: string, userId: string, outcome: TableSeat["outcome"], place: number | null): TableSeat => ({ gameId, userId, outcome, place })

describe("activityOf", () => {
  it("has whole weeks from a Monday, the last one ending today", () => {
    const days = activityOf([], NOW)
    expect(days).toHaveLength((ACTIVITY_WEEKS - 1) * 7 + 3)
    expect(days[0]?.day).toBe("2026-10-26")
    expect(days.at(-1)?.day).toBe("2026-12-23")
  })

  it("counts the games, the wins and the time of each day and leaves the older ones out", () => {
    const days = activityOf([seat("a", "2026-12-23T09:00:00Z", "win"), seat("b", "2026-12-23T01:00:00Z", "loss", 2, null), seat("c", "2026-12-20T23:59:00Z", "coop_win"), seat("d", "2026-01-01T00:00:00Z", "win")], NOW)
    expect(days.filter((day) => day.games > 0)).toEqual([
      { day: "2026-12-20", games: 1, wins: 1, seconds: 600 },
      { day: "2026-12-23", games: 2, wins: 1, seconds: 600 },
    ])
  })
})

describe("bestStreakOf", () => {
  it("is the longest run of wins in the order the games ended, whatever order they come in", () => {
    expect(bestStreakOf([seat("d", "2026-12-04T00:00:00Z", "win"), seat("a", "2026-12-01T00:00:00Z", "win"), seat("c", "2026-12-03T00:00:00Z", "loss"), seat("b", "2026-12-02T00:00:00Z", "coop_win")])).toBe(2)
    expect(bestStreakOf([])).toBe(0)
  })
})

describe("partnersOf", () => {
  it("lists who shared the most tables, with their own average place and share of wins there", () => {
    const seats = [other("1", "ann", "win", 1), other("2", "ann", "loss", 4), other("1", "bob", "loss", 2), other("3", "ann", "coop_win", null)]
    expect(partnersOf(seats, 5)).toEqual([
      { userId: "ann", games: 3, averagePlace: 2.5, winRate: 67 },
      { userId: "bob", games: 1, averagePlace: 2, winRate: 0 },
    ])
    expect(partnersOf(seats, 1)).toHaveLength(1)
  })
})

describe("careerOf", () => {
  it("has no average place for a member whose games give none", () => {
    expect(careerOf([seat("a", "2026-12-23T09:00:00Z", "coop_win")], [], { now: NOW, partners: 5 })).toMatchObject({ averagePlace: null, bestStreak: 1, partners: [] })
  })
})
