import { describe, expect, it } from "vitest"
import { REACTION_ARC, arcAngle, arcReactions, arcSlot, arcSliceAt } from "./reaction-wheel"

describe("reaction arc", () => {
  it("spreads the reactions from below the button's left, round its left, to above it", () => {
    expect(arcAngle(0, 6)).toBe(REACTION_ARC.from)
    expect(arcAngle(5, 6)).toBe(REACTION_ARC.to)
    // the first stands left of the button and a little below, the last above it
    expect(arcSlot(0, 6).x).toBeLessThan(0)
    expect(arcSlot(0, 6).y).toBeGreaterThan(0)
    expect(arcSlot(5, 6).y).toBeLessThan(-REACTION_ARC.radius * 0.9)
  })

  it("picks the reaction the finger slides toward, and nothing in the dead zone or away from the arc", () => {
    expect(arcSliceAt(-60, 0, 6)).toBe(1)
    expect(arcSliceAt(0, -60, 6)).toBe(4)
    expect(arcSliceAt(5, -5, 6)).toBeNull()
    // to the right or straight down: away from the arc
    expect(arcSliceAt(60, 0, 6)).toBeNull()
    expect(arcSliceAt(0, 60, 6)).toBeNull()
    expect(arcSliceAt(-10, -10, 0)).toBeNull()
  })

  it("stays clear of the edge of the screen at the button's right and of the message button under it", () => {
    for (let i = 0; i < REACTION_ARC.max; i++) {
      const { x, y } = arcSlot(i, REACTION_ARC.max)
      // the button's middle is 44 px from the right edge (a 48 px button 20 px from it)
      expect(x + REACTION_ARC.item / 2).toBeLessThanOrEqual(44)
      // the message button: 48 px, its middle 58 px under the button's (48 px and a 10 px gap)
      expect(Math.hypot(x, y - 58)).toBeGreaterThan(24 + REACTION_ARC.item / 2)
    }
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
})

describe("arcReactions", () => {
  it("keeps six, leaving out the ones to drop first", () => {
    const ids = ["clap", "laugh", "wow", "party", "evil", "sad", "fire", "love"].map((id) => ({ id }))
    expect(arcReactions(ids).map((r) => r.id)).toEqual(["clap", "laugh", "wow", "party", "fire", "love"])
    expect(arcReactions(ids.slice(0, 3))).toHaveLength(3)
  })
})
