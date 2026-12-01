import { describe, expect, it } from "vitest"
import { handActionPlace } from "./hand-action-layout"
import { screenHandFit, screenHandLayout } from "./screen-hand-layout"

const view = { distance: 6, halfWidth: 4.8, halfHeight: 3 }
const card = { width: 1, height: 2 }

describe("the buttons beside the hand on the screen", () => {
  it("stand just right of the last card, clear of it, and stack upward", () => {
    for (const count of [1, 5, 9]) {
      const last = screenHandLayout(count, view, card).at(-1)!
      const { scale } = screenHandFit(count, view, card)
      const lowest = handActionPlace(0, count, view, card)
      expect(lowest.x - lowest.width / 2).toBeGreaterThan(last.position.x + (card.width * scale) / 2)
      const above = handActionPlace(1, count, view, card)
      expect(above.x).toBe(lowest.x)
      expect(above.y - above.depth / 2).toBeGreaterThan(lowest.y + lowest.depth / 2)
    }
  })

  it("never lie under the bottom edge of the picture, and stay on it", () => {
    for (const count of [0, 1, 9]) {
      const place = handActionPlace(0, count, view, card)
      expect(place.y - place.depth / 2).toBeGreaterThan(-view.halfHeight)
      expect(place.x + place.width / 2).toBeLessThan(view.halfWidth)
    }
  })
})
