import { describe, expect, it } from "vitest"
import { placeIn, turnMove, turnSize } from "./phone-turn"

const box = { left: 0, top: 0, width: 400, height: 800 }

describe("phone turn", () => {
  it("reads a place of the page in an upright box as it is", () => {
    expect(placeIn(box, 100, 200, false)).toEqual({ u: 0.25, v: 0.25 })
  })

  it("reads the corners of a turned box in its own frame", () => {
    // turned a quarter clockwise, the screen's own top left is the page's top right
    expect(placeIn(box, 400, 0, true)).toEqual({ u: 0, v: 0 })
    // its own top right is the page's bottom right, its own bottom left the page's top left
    expect(placeIn(box, 400, 800, true)).toEqual({ u: 1, v: 0 })
    expect(placeIn(box, 0, 0, true)).toEqual({ u: 0, v: 1 })
  })

  it("turns a slide of the finger into the frame of the screen", () => {
    // down the page is to the screen's right, left on the page is down on the screen
    expect(turnMove(0, 10, true)).toEqual({ dx: 10, dy: -0 })
    expect(turnMove(-10, 0, true)).toEqual({ dx: 0, dy: 10 })
    expect(turnMove(3, 4, false)).toEqual({ dx: 3, dy: 4 })
  })

  it("swaps the size of a turned window", () => {
    expect(turnSize({ width: 400, height: 800 }, true)).toEqual({ width: 800, height: 400 })
    expect(turnSize({ width: 400, height: 800 }, false)).toEqual({ width: 400, height: 800 })
  })
})
