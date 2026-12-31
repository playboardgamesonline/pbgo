import { describe, expect, it } from "vitest"
import { betColumns, betValues } from "./bet-moment"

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

describe("the lines of the bet moment", () => {
  it("keeps twelve numbers on one line and cuts a longer row into two lines of the same length", () => {
    expect(betColumns(1)).toBe(1)
    expect(betColumns(12)).toBe(12)
    expect(betColumns(13)).toBe(7)
    expect(betColumns(24)).toBe(12)
  })
})
