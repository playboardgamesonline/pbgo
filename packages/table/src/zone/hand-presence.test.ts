import { describe, expect, it } from "vitest"
import { presenceOf } from "./hand-presence"

describe("presenceOf", () => {
  it("is nothing while the cards wait or are still far, and whole once they are all at their seat", () => {
    expect(presenceOf([], 1)).toBe(0)
    expect(presenceOf([null, null], 1)).toBe(0)
    expect(presenceOf([5, 8], 1)).toBe(0)
    expect(presenceOf([0, 0.4, 1], 1)).toBe(1)
  })

  it("grows as the cards come in", () => {
    const one = presenceOf([0, null, null], 1)
    const two = presenceOf([0, 0.2, 1.5], 1)
    expect(one).toBeCloseTo(1 / 3)
    expect(two).toBeGreaterThan(one)
    expect(two).toBeLessThan(1)
  })
})
