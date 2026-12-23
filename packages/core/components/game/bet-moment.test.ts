import { describe, expect, it } from "vitest"
import { betValues } from "./bet-moment"

describe("the numbers of the bet moment", () => {
  it("lists every number from the least to the most, both included", () => {
    expect(betValues(0, 4)).toEqual([0, 1, 2, 3, 4])
    expect(betValues(0, 0)).toEqual([0])
    expect(betValues(2, 3)).toEqual([2, 3])
  })

  it("is empty when the most is under the least", () => {
    expect(betValues(1, 0)).toEqual([])
  })
})
