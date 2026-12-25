import { describe, expect, it } from "vitest"
import { darkOf } from "./photo"

describe("darkOf", () => {
  it("keeps the hue of the table and makes it dark", () => {
    expect(darkOf(180, 120, 60)).toBe("hsl(30 50% 12%)")
    expect(darkOf(20, 40, 160)).toMatch(/^hsl\(231 60% 12%\)$/)
  })

  it("stays darker than a table that is dark already, and never black", () => {
    expect(darkOf(0, 51, 51)).toBe("hsl(180 60% 5%)")
  })

  it("is a plain dark grey for a table with no colour", () => {
    expect(darkOf(40, 40, 40)).toBe("hsl(0 0% 7%)")
  })
})
