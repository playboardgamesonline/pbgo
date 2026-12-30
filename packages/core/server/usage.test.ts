import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { vercelPace, vercelWindow } from "./usage"

describe("vercelPace", () => {
  const day = (date: string, request_hit_count: number) => ({ date: `${date}T00:00:00.000Z`, request_hit_count })

  it("is the mean of the last three complete days, without the day in course nor the ones before", () => {
    const days = [day("2026-12-30", 5), day("2026-12-26", 9_000), day("2026-12-27", 10), day("2026-12-28", 20), day("2026-12-29", 30)]
    expect(vercelPace(days, new Date("2026-12-30T12:00:00Z")).cdnRequests).toBe(20)
  })

  it("says nothing before a day is over", () => {
    expect(vercelPace([day("2026-12-30", 5)], new Date("2026-12-30T12:00:00Z"))).toEqual({})
  })
})

describe("vercelWindow", () => {
  const now = new Date("2026-12-30T12:00:00Z")
  const period = { start: Date.UTC(2026, 11, 26), end: Date.UTC(2027, 0, 25) }

  it("counts a Pro team over its billing cycle", () => {
    expect(vercelWindow({ plan: "pro", period }, now)).toEqual(period)
  })

  it("counts over the month for a free team, an unread one or a cycle that is not the one in course", () => {
    const month = { start: Date.UTC(2026, 11, 1), end: Date.UTC(2027, 0, 1) }
    expect(vercelWindow({ plan: "hobby", period }, now)).toEqual(month)
    expect(vercelWindow(undefined, now)).toEqual(month)
    expect(vercelWindow({ plan: "pro", period: { start: 1, end: 2 } }, now)).toEqual(month)
  })
})
