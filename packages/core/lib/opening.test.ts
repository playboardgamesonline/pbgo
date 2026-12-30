import { describe, expect, it } from "vitest"
import { OPENING, OPENING_DEFAULTS, openingLength, openingOf } from "./opening"

describe("the opening onto the table", () => {
  it("lets the words and the logo go together, before the black opens", () => {
    expect(OPENING.words.delay + OPENING.words.duration).toBeLessThanOrEqual(OPENING.veil.delay)
    expect(OPENING.mark.delay).toBe(OPENING.words.delay)
    expect(OPENING.mark.delay + OPENING.mark.duration).toBeLessThanOrEqual(OPENING.veil.delay)
  })

  it("lasts as long as its last piece", () => {
    const ends = [OPENING.words, OPENING.veil, OPENING.mark].map((p) => p.delay + p.duration)
    expect(openingLength()).toBeCloseTo(Math.max(...ends))
  })
})

describe("openingOf", () => {
  it("cuts at once when the screen does not open", () => {
    expect(openingLength(openingOf({ ...OPENING_DEFAULTS, open: false }))).toBe(0)
  })

  it("sends the logo up", () => {
    expect(openingOf().mark.rise).toBeGreaterThan(0)
  })
})
