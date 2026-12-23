import { describe, expect, it } from "vitest"
import { metalHeights, plankHeights } from "./hard-field"
import { plushHeights } from "./plush-field"

const SIZE = 128

/** The steepest step from one pixel to the next, inside the square and over its edges */
function steps(heights: Float32Array) {
  let inside = 0
  let edge = 0
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const here = heights[y * SIZE + x]!
      const across = Math.abs(here - heights[y * SIZE + ((x + 1) % SIZE)]!)
      const down = Math.abs(here - heights[((y + 1) % SIZE) * SIZE + x]!)
      if (x === SIZE - 1) edge = Math.max(edge, across)
      else inside = Math.max(inside, across)
      if (y === SIZE - 1) edge = Math.max(edge, down)
      else inside = Math.max(inside, down)
    }
  return { inside, edge }
}

describe.each([
  ["metal", metalHeights],
  ["planks", plankHeights],
  ["plush", plushHeights],
])("the table of %s", (_, heights) => {
  it("is the same for everybody, and has a relief", () => {
    const one = heights(SIZE, 11)
    expect(heights(SIZE, 11)).toEqual(one)
    expect(Math.max(...one) - Math.min(...one)).toBeGreaterThan(0.2)
  })
  it("repeats with no seam", () => {
    const { inside, edge } = steps(heights(SIZE, 11))
    expect(edge).toBeLessThanOrEqual(inside * 1.1)
  })
})
