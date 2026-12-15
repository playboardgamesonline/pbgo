import { describe, expect, it } from "vitest"
import { Vector3 } from "three"
import { dropPlan, packPlan, towerOpacity } from "./pack"

const at = { x: 0, z: 0 }

describe("packPlan", () => {
  it("ends with every card in one pile, one card per height, and takes the time it says", () => {
    const plan = packPlan(26, at, undefined, { x: 3, z: 1 })
    const ends = plan.steps.map((steps) => steps.at(-1)!)
    expect(new Set(ends.map((step) => step.to.position.y.toFixed(4))).size).toBe(26)
    for (const step of ends) expect([step.to.position.x, step.to.position.z]).toEqual([3, 1])
    expect(Math.max(...plan.steps.flat().map((step) => step.start + step.duration))).toBeCloseTo(plan.length)
  })

  it("never tilts a card: it lies flat, face down, at the end of every move", () => {
    const up = new Vector3()
    for (const step of packPlan(20, at).steps.flat()) {
      up.set(0, 0, 1).applyQuaternion(step.to.quaternion)
      expect(Math.abs(up.y)).toBeCloseTo(1, 5)
    }
  })

  it("lays a card that lands later in the scatter above the ones before it, and builds the pile above the whole scatter", () => {
    const plan = packPlan(30, at)
    const scatter = plan.steps.map((steps) => steps[0]!).sort((a, b) => a.start + a.duration - (b.start + b.duration))
    for (let i = 1; i < scatter.length; i++) expect(scatter[i]!.to.position.y).toBeGreaterThan(scatter[i - 1]!.to.position.y)
    const top = Math.max(...scatter.map((step) => step.to.position.y))
    for (const steps of plan.steps) expect(steps[1]!.to.position.y).toBeGreaterThan(top)
  })

  it("takes a card off the scatter only once every card that lay above it has gone", () => {
    const plan = packPlan(24, at)
    const cards = plan.steps.map((steps) => ({ y: steps[0]!.to.position.y, leaves: steps[1]!.start }))
    cards.sort((a, b) => b.y - a.y)
    for (let i = 1; i < cards.length; i++) expect(cards[i]!.leaves).toBeGreaterThanOrEqual(cards[i - 1]!.leaves)
  })

  it("is the same plan for the same cards", () => {
    expect(packPlan(12, at).length).toBe(packPlan(12, at).length)
  })
})

describe("dropPlan", () => {
  it("lays each card of the draw pile at its own height, from the bottom, each falling straight down the tower", () => {
    const plan = dropPlan(10, at)
    expect(new Set(plan.steps.map((steps) => steps[0]!.to.position.y.toFixed(4))).size).toBe(10)
    for (let i = 1; i < 10; i++) expect(plan.steps[i]![0]!.start).toBeGreaterThanOrEqual(plan.steps[i - 1]![0]!.start)
    expect(plan.steps.every((steps) => steps[0]!.fall)).toBe(true)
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
