import { describe, expect, it } from "vitest"
import { CURVES, cubicBezier, ease, EASING_NAMES } from "./easing"

describe("cubicBezier", () => {
  it("starts at 0 and ends at 1", () => {
    for (const curve of Object.values(CURVES)) {
      const [a, b, c, d] = curve
      const f = cubicBezier(a, b, c, d)
      expect(f(0)).toBe(0)
      expect(f(1)).toBe(1)
    }
  })

  it("is the line when its handles lie on the line", () => {
    const f = cubicBezier(0.25, 0.25, 0.75, 0.75)
    for (const u of [0.1, 0.33, 0.5, 0.9]) expect(f(u)).toBeCloseTo(u, 4)
  })

  it("matches the CSS ease curve at known points", () => {
    // `ease` is cubic-bezier(0.25, 0.1, 0.25, 1): at half the time it is about 80 % of the way
    expect(cubicBezier(0.25, 0.1, 0.25, 1)(0.5)).toBeCloseTo(0.8024, 3)
  })

  it("never goes back: the curves of the table only move forward", () => {
    for (const curve of Object.values(CURVES)) {
      const [a, b, c, d] = curve
      const f = cubicBezier(a, b, c, d)
      let last = 0
      for (let i = 1; i <= 100; i++) {
        const y = f(i / 100)
        expect(y).toBeGreaterThanOrEqual(last - 1e-9)
        last = y
      }
    }
  })

  it("a travel leaves smoothly and has covered most of the way by half its time", () => {
    expect(ease("travel", 0.2)).toBeLessThan(ease("standard", 0.2))
    expect(ease("travel", 0.5)).toBeGreaterThan(0.8)
    expect(ease("standard", 0.5)).toBeGreaterThan(0.8)
    expect(ease("exit", 0.5)).toBeLessThan(0.35)
  })

  it("reads a curve written as CSS writes it", () => {
    expect(ease("cubic-bezier(0.25, 0.1, 0.25, 1)", 0.5)).toBeCloseTo(0.8024, 3)
    expect(ease("cubic-bezier(nope)", 0.5)).toBe(ease("gentle", 0.5))
  })

  it("names every curve as an easing", () => {
    for (const name of Object.keys(CURVES)) expect(EASING_NAMES).toContain(name)
  })
})
