import { describe, expect, it } from "vitest"
import { keepInside, slideInside } from "./table-overlay"

describe("an overlay kept inside the canvas", () => {
  it("does not move a panel that is inside", () => expect(keepInside(100, 200, 10, 1000)).toBe(0))
  it("slides a panel back from either edge", () => {
    expect(keepInside(-50, 200, 10, 1000)).toBe(60)
    expect(keepInside(900, 200, 10, 1000)).toBe(-100)
  })
  it("centres a panel longer than the room", () => expect(keepInside(0, 500, 0, 300)).toBe(-100))
})

describe("an overlay kept inside a screen turned on a phone held upright", () => {
  // The glass is 390 × 844; the screen is turned a quarter clockwise, so the canvas is 844 wide and 390 tall in its own frame
  const frame = { left: 0, top: 0, width: 390, height: 844 }
  /** The panel's box on the page for a place in the turned screen (its left and top there), as the browser shows it */
  const onPage = (left: number, top: number, width: number, height: number) => ({ left: 390 - top - height, top: left, width: height, height: width })

  it("matches the upright reading when the screen is not turned", () => {
    expect(slideInside({ left: 0, top: 0, width: 844, height: 390 }, { left: 700, top: -20, width: 200, height: 60 }, { x: 0, y: 0 }, 12, false)).toEqual({ x: -68, y: 32 })
  })

  it("reads the panel in the turned frame", () => {
    // 200 × 60 in the screen, sticking out of its right and its top
    expect(slideInside(frame, onPage(700, -20, 200, 60), { x: 0, y: 0 }, 12, true)).toEqual({ x: -68, y: 32 })
  })

  it("settles at once rather than chasing its own correction", () => {
    let slide = { x: 0, y: 0 }
    const base = { left: 700, top: -20 }
    for (let frameCount = 0; frameCount < 5; frameCount++) {
      const rect = onPage(base.left + slide.x, base.top + slide.y, 200, 60)
      slide = slideInside(frame, rect, slide, 12, true)
    }
    expect(slide).toEqual({ x: -68, y: 32 })
  })
})
