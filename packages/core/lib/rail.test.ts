import { describe, expect, it } from "vitest"
import { RAIL, railWidth } from "./rail"

describe("railWidth", () => {
  it("gives a computer its column, narrower in a small window", () => {
    expect(railWidth({ width: 1440, height: 900 })).toBe(230 + RAIL.margin)
    expect(railWidth({ width: 1100, height: 700 })).toBe(RAIL.least + RAIL.margin)
    expect(railWidth({ width: 2560, height: 1440 })).toBe(RAIL.most + RAIL.margin)
  })
  it("gives a phone and a window held upright none", () => {
    expect(railWidth({ width: 844, height: 390 })).toBe(0)
    expect(railWidth({ width: 932, height: 430 })).toBe(0)
    expect(railWidth({ width: 820, height: 1180 })).toBe(0)
    expect(railWidth({ width: 1024, height: 1366 })).toBe(0)
  })
  it("leaves the board more than half of every window", () => {
    for (let width = 600; width < 2600; width += 20) for (let height = 300; height < 1500; height += 50) expect(railWidth({ width, height })).toBeLessThan(width / 2)
  })
})
