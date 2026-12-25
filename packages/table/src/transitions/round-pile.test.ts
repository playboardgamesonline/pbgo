import { describe, expect, it } from "vitest"
import { dealtCount, drawnCount, pouredCount } from "./round-pile"

describe("the draw pile at the end of a round", () => {
  it("never has fewer than the new round leaves it", () => {
    expect(pouredCount(12, 20, 40)).toBe(40)
  })

  it("holds them all when the deal is about to take from it, whatever the new round leaves", () => {
    expect(pouredCount(12, 30, 40)).toBe(42)
    expect(pouredCount(20, 15, 0)).toBe(35)
  })

  it("goes down with the deal, to what the new round leaves", () => {
    const counts = [0, 0.25, 0.5, 0.75, 1, 1.2].map((share) => dealtCount(35, 5, share))
    expect(counts[0]).toBe(35)
    expect(counts).toEqual([...counts].sort((a, b) => b - a))
    expect(counts.slice(-2)).toEqual([5, 5])
  })

  it("is seen going down from the first cards dealt, though it draws fewer than it holds", () => {
    const drawn = [40, 30, 20, 10, 0].map((left) => drawnCount(left, { from: 40, to: 0, limit: 14 }))
    expect(drawn).toEqual([14, 11, 7, 4, 0])
    expect(drawnCount(60, { from: 60, to: 40, limit: 14 })).toBe(14)
  })
})
