import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { BreakRing, ROUND_BREAK_SECONDS, RoundPoints } from "./round-break"

describe("the ring of a break", () => {
  it("writes the whole seconds that are left, and says them to a screen reader", () => {
    const html = renderToStaticMarkup(createElement(BreakRing, { seconds: ROUND_BREAK_SECONDS, left: 3.2 }))
    expect(html).toContain('role="timer"')
    expect(html).toContain("Next round in 4 s")
    expect(html).toContain(">4<")
  })

  it("is full at the start of the break and empty at its end, and never past either", () => {
    const offset = (left: number) => Number(/stroke-dashoffset="([^"]+)"/.exec(renderToStaticMarkup(createElement(BreakRing, { seconds: 6, left })))![1])
    expect(offset(6)).toBe(0)
    expect(offset(9)).toBe(0)
    expect(offset(0)).toBeCloseTo(2 * Math.PI * 15)
    expect(offset(-1)).toBeCloseTo(2 * Math.PI * 15)
  })
})

describe("the points of a round", () => {
  it("signs the points and writes the total after them", () => {
    const html = renderToStaticMarkup(createElement(RoundPoints, { points: 18, total: 87, unit: "pts" }))
    expect(html).toContain("+18")
    expect(html).toContain("87 pts")
  })

  it("dims a round that gave nothing", () => {
    expect(renderToStaticMarkup(createElement(RoundPoints, { points: 0 }))).toContain("opacity-50")
    expect(renderToStaticMarkup(createElement(RoundPoints, { points: -5 }))).not.toContain("opacity-50")
  })
})
