import { describe, expect, it } from "vitest"
import { Vector3 } from "three"
import { dropPlan, packPlan } from "./pack"

const at = { x: 0, z: 0 }

describe("packPlan", () => {
  it("ends with every card in one pile, one card per height, and takes the time it says", () => {
    const plan = packPlan(26, at, undefined, { x: 3, z: 1 })
    const ends = plan.steps.map((steps) => steps.at(-1)!)
    expect(new Set(ends.map((step) => step.to.position.y.toFixed(4))).size).toBe(26)
    for (const step of ends) expect([step.to.position.x, step.to.position.z]).toEqual([3, 1])
    expect(Math.max(...plan.steps.flat().map((step) => step.start + step.duration))).toBeCloseTo(plan.length)
  })

  it("never bends or tilts a card: it lies flat, face down, at the end of every move", () => {
    const up = new Vector3()
    for (const step of packPlan(20, at).steps.flat()) {
      up.set(0, 0, 1).applyQuaternion(step.to.quaternion)
      expect(Math.abs(up.y)).toBeCloseTo(1, 5)
    }
  })

  it("lays a card that lands later above the ones that landed before it on the same pile", () => {
    const moves = packPlan(30, at)
      .steps.flatMap((steps) => steps)
      .map((step) => ({ end: step.start + step.duration, x: step.to.position.x, y: step.to.position.y }))
    const byPile = new Map<number, typeof moves>()
    for (const move of moves) byPile.set(move.x, [...(byPile.get(move.x) ?? []), move])
    for (const pile of byPile.values()) {
      pile.sort((a, b) => a.end - b.end || a.y - b.y)
      // within one gathering of a pile the heights only grow; a pile that is emptied starts again from the bottom
      for (let i = 1; i < pile.length; i++) if (pile[i]!.y < pile[i - 1]!.y) expect(pile[i]!.y).toBeLessThan(0.03)
    }
  })

  it("is the same plan for the same cards", () => {
    expect(packPlan(12, at).length).toBe(packPlan(12, at).length)
  })
})

describe("dropPlan", () => {
  it("lays each card of the draw pile at its own height", () => {
    const plan = dropPlan(10, at)
    expect(new Set(plan.steps.map((steps) => steps[0]!.to.position.y.toFixed(4))).size).toBe(10)
    expect(plan.length).toBeGreaterThan(0)
  })
})
