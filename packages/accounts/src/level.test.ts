import { describe, expect, it } from "vitest"
import { LEVEL_FIRST_STEP, LEVEL_STEP_GROWTH, levelOf, levelProgress, xpToReach } from "./level"

describe("levelOf", () => {
  it("starts everybody at level 1 with nothing to show", () => {
    expect(levelOf(0)).toEqual({ level: 1, xp: 0, from: 0, to: 100 })
    expect(levelProgress(levelOf(0))).toBe(0)
  })
  it("takes 100 points for level 2, then 50 more for each level than for the one before", () => {
    expect(LEVEL_FIRST_STEP).toBe(100)
    expect(LEVEL_STEP_GROWTH).toBe(50)
    expect([1, 2, 3, 4, 5, 6, 10, 20].map(xpToReach)).toEqual([0, 100, 250, 450, 700, 1000, 2700, 10_450])
    expect(levelOf(99).level).toBe(1)
    expect(levelOf(100).level).toBe(2)
    expect(levelOf(249).level).toBe(2)
    expect(levelOf(250).level).toBe(3)
    expect(levelOf(2700).level).toBe(10)
  })
  it("puts a member with nine usual games (375 points) at level 3", () => {
    expect(levelOf(375)).toEqual({ level: 3, xp: 375, from: 250, to: 450 })
  })
  it("agrees with the table of points for the first thousand levels", () => {
    for (let n = 1; n < 1000; n++) {
      expect(levelOf(xpToReach(n)).level).toBe(n)
      expect(levelOf(xpToReach(n + 1) - 1).level).toBe(n)
    }
  })
  it("says how far the next level is", () => {
    expect(levelProgress(levelOf(50))).toBe(0.5)
    expect(levelOf(300)).toEqual({ level: 3, xp: 300, from: 250, to: 450 })
    expect(levelProgress(levelOf(300))).toBeCloseTo(50 / 200)
  })
  it("counts what is not a whole number of points, or is negative, as 0", () => {
    for (const bad of [-5, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(levelOf(bad)).toEqual(levelOf(0))
  })
})
