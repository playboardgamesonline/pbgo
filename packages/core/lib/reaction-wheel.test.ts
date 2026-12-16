import { describe, expect, it } from "vitest"
import { REACTION_ARC, arcAngle, arcReactions, arcRadius, arcSlot, arcSliceAt } from "./reaction-wheel"

describe("reaction arc", () => {
  it("spreads the reactions from the left of the button to above it", () => {
    expect(arcAngle(0, 8)).toBe(180)
    expect(arcAngle(7, 8)).toBe(270)
    expect(arcSlot(0, 8, 100)).toEqual({ x: -100, y: 0 })
    expect(arcSlot(7, 8, 100).y).toBe(-100)
    expect(Math.abs(arcSlot(7, 8, 100).x)).toBeLessThan(0.01)
  })

  it("picks the reaction the finger slides toward, and nothing in the dead zone or away from the arc", () => {
    expect(arcSliceAt(-60, 0, 8)).toBe(0)
    expect(arcSliceAt(0, -60, 8)).toBe(7)
    expect(arcSliceAt(5, -5, 8)).toBeNull()
    // to the right or down: away from the arc
    expect(arcSliceAt(60, 0, 8)).toBeNull()
    expect(arcSliceAt(0, 60, 8)).toBeNull()
    expect(arcSliceAt(-10, -10, 0)).toBeNull()
  })

  it("the reaction picked is the one drawn where the finger is", () => {
    for (const count of [3, 6, 8, 9]) {
      for (let i = 0; i < count; i++) {
        const { x, y } = arcSlot(i, count)
        expect(arcSliceAt(x, y, count)).toBe(i)
      }
    }
  })

  it("keeps neighbours apart on a full arc, so that a finger tells them apart", () => {
    const a = arcSlot(0, REACTION_ARC.max)
    const b = arcSlot(1, REACTION_ARC.max)
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(REACTION_ARC.item)
  })

  it("draws a smaller arc where the window has less room above the button", () => {
    expect(arcRadius(800, 600)).toBe(REACTION_ARC.radius)
    expect(arcRadius(800, 150)).toBe(150 - REACTION_ARC.item / 2 - REACTION_ARC.margin)
  })
})

describe("arcReactions", () => {
  it("keeps six, leaving out the ones to drop first", () => {
    const ids = ["clap", "laugh", "wow", "party", "evil", "sad", "fire", "love"].map((id) => ({ id }))
    expect(arcReactions(ids).map((r) => r.id)).toEqual(["clap", "laugh", "wow", "party", "fire", "love"])
    expect(arcReactions(ids.slice(0, 3))).toHaveLength(3)
  })
})
