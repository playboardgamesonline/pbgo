import { describe, expect, it } from "vitest"
import { drapeFolds } from "./drape"

describe("the folds of a drawn cloth", () => {
  it("are the same for the same seed and others for another", () => {
    expect(drapeFolds(7, 4)).toEqual(drapeFolds(7, 4))
    expect(drapeFolds(7, 4)).not.toEqual(drapeFolds(7, 5))
  })

  it("each have a light, a hollow and strokes of the pen, and reach no farther than one repeat past the square, where they are drawn again", () => {
    const folds = drapeFolds(7, 4)
    expect(folds.filter((fold) => fold.kind === "light")).toHaveLength(7)
    expect(folds.filter((fold) => fold.kind === "dark")).toHaveLength(7)
    expect(folds.filter((fold) => fold.kind === "line").length).toBeGreaterThanOrEqual(14)
    for (const { spine, width, strength } of folds) {
      expect(strength).toBeGreaterThan(0)
      expect(strength).toBeLessThanOrEqual(1)
      for (const { x, y } of spine) {
        expect(x - width).toBeGreaterThan(-1)
        expect(x + width).toBeLessThan(2)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThan(2)
      }
    }
  })
})
