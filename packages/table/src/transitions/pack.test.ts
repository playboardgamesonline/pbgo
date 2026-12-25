import { describe, expect, it } from "vitest"
import { dropFrom, dropPlan, packPose, towerOpacity } from "./pack"

const at = { x: 0, z: 0 }

describe("dropPlan", () => {
  it("lays each card of the draw pile at its own height, from the bottom, each falling straight down the tower", () => {
    const plan = dropPlan(10, at)
    expect(new Set(plan.steps.map((steps) => steps[0]!.to.position.y.toFixed(4))).size).toBe(10)
    for (let i = 1; i < 10; i++) expect(plan.steps[i]![0]!.start).toBeGreaterThanOrEqual(plan.steps[i - 1]![0]!.start)
    // halfway through its fall a card has come down a quarter of the way
    const { start, duration, to } = plan.steps[4]![0]!
    const from = dropFrom(at, 4)
    const pose = packPose(dropFrom(at, 4), from, plan.steps[4]!, start + duration / 2)
    expect(pose.position.y).toBeCloseTo(from.position.y + (to.position.y - from.position.y) / 4)
  })
})

describe("towerOpacity", () => {
  it("shows nothing at the top of the tower, a quarter halfway, three quarters near the foot and all once down", () => {
    expect(towerOpacity(4, 4)).toBeCloseTo(0)
    expect(towerOpacity(2, 4)).toBeCloseTo(0.25)
    expect(towerOpacity(0.1, 4)).toBeGreaterThan(0.7)
    expect(towerOpacity(0.1, 4)).toBeLessThan(0.76)
    expect(towerOpacity(0, 4)).toBe(1)
  })
})
