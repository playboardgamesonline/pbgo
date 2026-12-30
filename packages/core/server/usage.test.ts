import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { vercelWindow } from "./usage"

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
