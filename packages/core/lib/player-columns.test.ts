import { describe, expect, it } from "vitest"
import { playerColumns, playerRows } from "./player-columns"

describe("the columns of the list of the players", () => {
  it("is one for a few players, then two, and three at the most", () => {
    expect([2, 6, 7, 10, 12, 13, 30].map((players) => playerColumns(players, true))).toEqual([1, 1, 2, 2, 2, 3, 3])
    expect([2, 5, 6, 10, 11, 30].map((players) => playerColumns(players, false))).toEqual([1, 1, 2, 2, 3, 3])
  })
  it("never makes the list of a larger table much taller than the one it had in one column", () => {
    for (let players = 1; players <= 18; players++) {
      expect(playerRows(players, true)).toBeLessThanOrEqual(6)
      expect(playerRows(players, false)).toBeLessThanOrEqual(6)
    }
  })
})
