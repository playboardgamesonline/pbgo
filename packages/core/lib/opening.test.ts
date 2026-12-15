import { describe, expect, it } from "vitest"
import { OPENING, OPENING_DEFAULTS, openingLength, openingOf } from "./opening"

describe("the opening onto the table", () => {
  it("lets the words go before the black opens, and the mark linger past it", () => {
    expect(OPENING.words.delay + OPENING.words.duration).toBeLessThanOrEqual(OPENING.veil.delay)
    expect(OPENING.mark.delay + OPENING.mark.duration).toBeGreaterThan(OPENING.veil.delay + OPENING.veil.duration - 0.1)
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

  it("lets the logo go with the words when it does not stay", () => {
    const o = openingOf({ ...OPENING_DEFAULTS, logo: false })
    expect(o.mark).toEqual({ ...o.words, scale: 1 })
  })
})
