import { describe, expect, it } from "vitest"
import { keptGoal } from "./length"

describe("keptGoal", () => {
  it("keeps the goal of the table, and nothing for one that has none", () => {
    expect(keptGoal({ goal: 7 })).toEqual({ goal: 7 })
    expect(keptGoal({})).toEqual({})
  })

  it("refuses what no game can end at", () => {
    for (const goal of [0, -1, 2.5, Number.NaN]) expect(() => keptGoal({ goal })).toThrow(RangeError)
  })
})
