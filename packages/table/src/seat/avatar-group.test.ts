import { describe, expect, it } from "vitest"
import { groupPlaces, hoverOffset } from "./avatar-group-layout"

describe("groupPlaces", () => {
  it("centres the group, one avatar alone in the middle", () => {
    expect(groupPlaces(1, 0.6)).toEqual([0])
    const three = groupPlaces(3, 1)
    expect(three[1]).toBe(0)
    expect(three[0]).toBeCloseTo(-three[2]!)
  })
  it("overlaps the avatars, and more in a narrow room", () => {
    const wide = groupPlaces(4, 1)
    expect(wide[1]! - wide[0]!).toBeLessThan(1)
    const narrow = groupPlaces(4, 1, 1.6)
    expect(narrow[3]! - narrow[0]! + 1).toBeCloseTo(1.6)
  })
})

describe("hoverOffset", () => {
  it("is still with less motion and small without", () => {
    expect(hoverOffset(3, 1, true)).toBe(0)
    for (let t = 0; t < 5; t += 0.3) expect(Math.abs(hoverOffset(t, 1, false))).toBeLessThanOrEqual(0.1)
  })
})
