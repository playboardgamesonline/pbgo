import { beforeEach, describe, expect, it } from "vitest"
import { castAt, castOwner, forgetTops, isTop } from "./cast"

describe("the shadow a card casts", () => {
  it("is none for a card that lies on the table", () => {
    expect(castAt(0, 0.5).opacity).toBe(0)
    expect(castAt(0.004, 0.5).opacity).toBeLessThan(0.01)
  })

  it("grows darker, wider and farther with the height, and never darker than asked", () => {
    const low = castAt(0.2, 0.5)
    const high = castAt(0.8, 0.5)
    expect(high.opacity).toBeGreaterThan(low.opacity)
    expect(high.grow).toBeGreaterThan(low.grow)
    expect(high.shift).toBeGreaterThan(low.shift)
    expect(castAt(2, 0.5).opacity).toBeLessThan(0.5)
  })

  it("is gone for a card held in front of the eye", () => {
    expect(castAt(5, 0.5).opacity).toBe(0)
  })
})

describe("the top of a pile", () => {
  beforeEach(forgetTops)
  const a = castOwner()
  const b = castOwner()

  it("is the highest card of those that lie in one place", () => {
    expect(isTop(a, 0, 0, 0.1, 0)).toBe(true)
    expect(isTop(b, 0.05, 0, 0.3, 0)).toBe(true)
    expect(isTop(a, 0, 0, 0.1, 0.016)).toBe(false)
    expect(isTop(b, 0.05, 0, 0.3, 0.016)).toBe(true)
  })

  it("is each of two cards side by side", () => {
    expect(isTop(a, 0, 0, 0, 0)).toBe(true)
    expect(isTop(b, 1.3, 0, 0, 0)).toBe(true)
    expect(isTop(a, 0, 0, 0, 0.016)).toBe(true)
  })

  it("goes to the card below once the top has left", () => {
    isTop(a, 0, 0, 0.1, 0)
    isTop(b, 0, 0, 0.3, 0)
    expect(isTop(a, 0, 0, 0.1, 1)).toBe(true)
  })

  it("holds for the cards of a pile that lie across two squares", () => {
    isTop(a, 0.24, 0, 0.1, 0)
    isTop(b, 0.26, 0, 0.3, 0)
    expect(isTop(a, 0.24, 0, 0.1, 0.016)).toBe(false)
    expect(isTop(b, 0.26, 0, 0.3, 0.016)).toBe(true)
  })
})
