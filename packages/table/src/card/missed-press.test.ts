import { describe, expect, it } from "vitest"
import { noteMissedPress, sinceMissedPress } from "./missed-press"

describe("the last press that chose nothing", () => {
  it("is never before the first one", () => {
    expect(sinceMissedPress(1000)).toBe(Number.POSITIVE_INFINITY)
  })

  it("tells the seconds since it was noted", () => {
    noteMissedPress(2000)
    expect(sinceMissedPress(2500)).toBe(0.5)
    noteMissedPress(3000)
    expect(sinceMissedPress(3000)).toBe(0)
  })
})
