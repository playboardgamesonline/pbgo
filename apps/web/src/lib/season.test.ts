import { describe, expect, it } from "vitest"
import { isChristmasSeason } from "./season"

describe("isChristmasSeason", () => {
  it.each(["2026-12-01T00:00:00Z", "2026-12-25T12:00:00Z", "2027-01-06T23:59:59Z"])("holds on %s", (day) => expect(isChristmasSeason(new Date(day))).toBe(true))
  it.each(["2026-11-30T23:59:59Z", "2027-01-07T00:00:00Z", "2027-07-14T12:00:00Z"])("is over on %s", (day) => expect(isChristmasSeason(new Date(day))).toBe(false))
})
