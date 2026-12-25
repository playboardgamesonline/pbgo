import { describe, expect, it } from "vitest"
import { isHatSeason } from "./hat-season"

describe("the hat of the title", () => {
  it.each([
    ["2026-11-30T23:59:00Z", false],
    ["2026-12-01T00:00:00Z", true],
    ["2026-12-25T12:00:00Z", true],
    ["2027-01-06T23:59:00Z", true],
    ["2027-01-07T00:00:00Z", false],
    ["2027-07-01T12:00:00Z", false],
  ])("%s: %s", (now, worn) => {
    expect(isHatSeason(new Date(now))).toBe(worn)
  })
})
