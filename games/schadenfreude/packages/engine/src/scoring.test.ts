import { describe, expect, it } from "vitest"
import { nextLeaderOf, pileValue, trackOf, winnerOf } from "./scoring"

describe("the points", () => {
  it("are the sum of the values of the pile", () => expect(pileValue(["dagger:3", "helm:1", "potion:9", "axe:-2", "jester:0"])).toBe(11))
  it("never take a marker below 0, and what is lost there is not owed later", () => expect(trackOf([[-3, 10], [5, -4]], 2)).toEqual([[0, 10], [5, 6]]))
})

describe("the winner", () => {
  it("is the highest at 40 or under", () => {
    expect(winnerOf([41, 38, 20])).toBe(1)
    expect(winnerOf([41, 40, 39])).toBe(1)
  })
  it("is the next one when the highest are tied", () => {
    expect(winnerOf([44, 38, 38, 12])).toBe(3)
    expect(winnerOf([44, 38, 38, 12, 12])).toBeNull()
  })
  it("is the highest when everybody is out", () => {
    expect(winnerOf([41, 42, 41])).toBe(1)
    expect(winnerOf([45, 45, 41])).toBe(2)
  })
  it("is nobody when every total that counts is shared", () => expect(winnerOf([41, 41, 44, 44])).toBeNull())
})

describe("the leader of the next round", () => {
  it("is the lowest", () => expect(nextLeaderOf([12, 3, 9])).toBe(1))
  it("is the next lowest when the lowest are tied", () => expect(nextLeaderOf([3, 9, 3, 12])).toBe(1))
  it("is nobody known when every total is shared", () => expect(nextLeaderOf([5, 5, 5])).toBeNull())
})
