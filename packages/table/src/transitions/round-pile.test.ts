import { describe, expect, it } from "vitest"
import { dealtCount, pouredCount } from "./round-pile"

describe("the draw pile at the end of a round", () => {
  it("has the cards the new round leaves it once those of the table are on it", () => {
    expect(pouredCount(12, 30, 40)).toBe(40)
  })

  it("holds them all when the deal is about to take from it, whatever the new round leaves", () => {
    expect(pouredCount(20, 15, 0)).toBe(35)
  })

  it("goes down with the deal, to what the new round leaves", () => {
    const counts = [0, 0.25, 0.5, 0.75, 1, 1.2].map((share) => dealtCount(35, 5, share))
    expect(counts[0]).toBe(35)
    expect(counts).toEqual([...counts].sort((a, b) => b - a))
    expect(counts.slice(-2)).toEqual([5, 5])
  })
})
