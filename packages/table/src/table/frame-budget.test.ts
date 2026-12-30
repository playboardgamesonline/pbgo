import { describe, expect, it } from "vitest"
import { createFrameMeter, lowerDensity, pixelBudget } from "./frame-budget"

const meter = () => createFrameMeter({ frames: 3, gapMs: 250 })

describe("lowerDensity", () => {
  it("goes down a step at a time and stops at the last", () => {
    expect(lowerDensity(2)).toBe(1.5)
    expect(lowerDensity(1.5)).toBe(1.2)
    expect(lowerDensity(1)).toBe(1)
  })
  it("starts from any density of a screen", () => expect(lowerDensity(1.75)).toBe(1.5))
})

describe("createFrameMeter", () => {
  it("says nothing before it has seen enough", () => {
    const m = meter()
    expect(m.note(40)).toBeNull()
    expect(m.note(40)).toBeNull()
    expect(m.note(40)).toBe(40)
  })
  it("gives the average of a batch, and measures the next frames afresh", () => {
    const m = meter()
    expect([16, 17, 18].map(m.note)).toEqual([null, null, 17])
    expect([33, 33, 33].map(m.note)).toEqual([null, null, 33])
  })
  it("leaves out the time a page was away", () => expect([16, 5000, 16, 16].map(meter().note)).toEqual([null, null, null, 16]))
})

describe("pixelBudget", () => {
  /** The densities a table goes through on a device whose frames take `cost` milliseconds at a density */
  const drawn = (cost: (density: number, batch: number) => number, batches = 10) => {
    const budget = pixelBudget()
    let density = 2
    return Array.from({ length: batches }, (_, batch) => (density = budget.next(cost(density, batch), density)))
  }
  it("keeps the sharpness of a device that keeps up", () => expect(new Set(drawn(() => 17))).toEqual(new Set([2])))
  it("does not count one slow moment", () => expect(new Set(drawn((_, batch) => (batch % 3 === 0 ? 40 : 17)))).toEqual(new Set([2])))
  it("goes down a step at a time where fewer pixels are faster", () => expect(drawn((density) => density * density * 15, 6)).toEqual([2, 1.5, 1.5, 1.2, 1.2, 1.2]))
  it("gives the sharpness back, for good, where fewer pixels change nothing", () => expect(drawn(() => 33, 8)).toEqual([2, 1.5, 2, 2, 2, 2, 2, 2]))
})
