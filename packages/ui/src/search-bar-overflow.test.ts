import { describe, expect, it } from "vitest"

import { fittingCount } from "./platform/search-bar-overflow"

// Five filters of 100px, 4px apart, and a "Filters" button of 80px
const widths = [100, 100, 100, 100, 100]

describe("fittingCount", () => {
  it("keeps every filter in the row when they all fit, without the button", () => {
    expect(fittingCount(widths, 80, 516)).toBe(5)
  })

  it("leaves the room of the button once one filter does not fit", () => {
    // 515px: the five need 516; with the button (80) and 4px after each filter, four fit (80 + 4 × 104 = 496, a fifth would be 600)
    expect(fittingCount(widths, 80, 515)).toBe(4)
    expect(fittingCount(widths, 80, 400)).toBe(3)
  })

  it("puts every filter in the panel when not even the first fits beside the button", () => {
    expect(fittingCount(widths, 80, 150)).toBe(0)
  })
})
