import { describe, expect, it } from "vitest"
import { wearField } from "./wear-field"
import { vignetteGradient } from "./table"

describe("the wear of a table", () => {
  it("is the same for the same seed, and another for another", () => {
    expect(wearField(128, 3)).toEqual(wearField(128, 3))
    expect(wearField(128, 3)).not.toEqual(wearField(128, 4))
  })
  it("leaves most of the cloth untouched and moves the rest only a little", () => {
    const field = wearField(256, 3)
    const marked = field.filter((v) => v !== 0).length
    expect(marked / field.length).toBeLessThan(0.5)
    expect(Math.max(...field.map(Math.abs))).toBeLessThan(0.6)
  })
  it("has no mark at all when it is asked for none", () => {
    expect(wearField(64, 3, { scuffs: 0, smudges: 0, rings: 0 }).every((v) => v === 0)).toBe(true)
  })
})

describe("the vignette of the window", () => {
  it("is clear in the middle and dark in the corners", () => {
    expect(vignetteGradient({ strength: 0.6, reach: 0.4 })).toBe("radial-gradient(ellipse farthest-corner at 50% 50%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.27) 73%, rgba(0,0,0,0.6) 100%)")
  })
})
