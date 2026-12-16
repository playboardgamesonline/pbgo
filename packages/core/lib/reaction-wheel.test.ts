import { describe, expect, it } from "vitest"
import { REACTION_WHEEL, wheelCentre, wheelSlot, wheelSliceAt } from "./reaction-wheel"

describe("reaction wheel", () => {
  it("puts the first reaction at the top and goes clockwise", () => {
    expect(wheelSlot(0, 8, 100)).toEqual({ x: 0, y: -100 })
    expect(wheelSlot(2, 8, 100)).toEqual({ x: 100, y: 0 })
    expect(wheelSlot(4, 8, 100).y).toBe(100)
    expect(wheelSlot(6, 8, 100).x).toBe(-100)
  })

  it("picks the slice the finger points to, and nothing in the dead zone", () => {
    expect(wheelSliceAt(0, -60, 8)).toBe(0)
    expect(wheelSliceAt(60, 0, 8)).toBe(2)
    expect(wheelSliceAt(-60, 0, 8)).toBe(6)
    expect(wheelSliceAt(-15, -60, 8)).toBe(0)
    expect(wheelSliceAt(-50, -50, 8)).toBe(7)
    expect(wheelSliceAt(5, 5, 8)).toBeNull()
    expect(wheelSliceAt(10, 10, 0)).toBeNull()
  })

  it("the slice picked is the one drawn where the finger is", () => {
    for (let i = 0; i < 9; i++) {
      const { x, y } = wheelSlot(i, 9)
      expect(wheelSliceAt(x, y, 9)).toBe(i)
    }
  })

  it("keeps the whole wheel inside the window when its button is in a corner", () => {
    const reach = REACTION_WHEEL.radius + REACTION_WHEEL.item / 2 + 8
    const c = wheelCentre(820, 360, 844, 390)
    expect(c.x).toBe(844 - reach)
    expect(c.y).toBe(390 - reach)
    expect(wheelCentre(400, 200, 844, 390)).toEqual({ x: 400, y: 200 })
  })

  it("gives every reaction a target a finger can hit", () => {
    expect(REACTION_WHEEL.item).toBeGreaterThanOrEqual(44)
    // neighbours on a wheel of eight do not overlap
    const a = wheelSlot(0, 8)
    const b = wheelSlot(1, 8)
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(REACTION_WHEEL.item)
  })
})
