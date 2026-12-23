import { describe, expect, it } from "vitest"
import { scoreGroups } from "./score-groups"

const players = ["ana", "bob", "cleo", "dan"].map((id) => ({ id }))
const read = (...shared: Parameters<typeof scoreGroups>[1] & object) => scoreGroups(players, shared).map((group) => [group.players.map((p) => p.id).join(), group.shared?.score ?? null])

describe("scoreGroups", () => {
  it("keeps a table with no shared score as one list in seat order", () => {
    expect(scoreGroups(players)).toEqual([{ players, shared: null }])
  })

  it("gives a table that plays together one score", () => {
    expect(read({ players: ["ana", "bob", "cleo", "dan"], score: 12, of: 25 })).toEqual([["ana,bob,cleo,dan", 12]])
  })

  it("stands the players of a team together, whatever their seats", () => {
    expect(read({ players: ["bob", "dan"], score: 1 }, { players: ["ana", "cleo"], score: 3 })).toEqual([
      ["ana,cleo", 3],
      ["bob,dan", 1],
    ])
  })

  it("keeps the players who share no score", () => {
    expect(read({ players: ["bob", "cleo"], score: 2 })).toEqual([
      ["ana,dan", null],
      ["bob,cleo", 2],
    ])
  })
})
