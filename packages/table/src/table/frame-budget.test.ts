import { describe, expect, it } from "vitest"
import { createFrameMeter, lowerDensity } from "./frame-budget"

const meter = () => createFrameMeter({ frames: 3, slowMs: 26, gapMs: 250 })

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
    expect(m.note(40)).toBe(true)
  })
  it("finds a device that keeps up, and measures the next frames afresh", () => {
    const m = meter()
    expect([16, 17, 16].map(m.note)).toEqual([null, null, false])
    expect([33, 33, 33].map(m.note)).toEqual([null, null, true])
  })
  it("leaves out the time a page was away", () => expect([16, 5000, 16, 16].map(meter().note)).toEqual([null, null, null, false]))
})
