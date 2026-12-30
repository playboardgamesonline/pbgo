import { describe, expect, it } from "vitest"
import { restartCalledOff, restartOf, restartOpen, withoutVote } from "./restart"

const seats = (...ids: string[]) => ids.map((id) => ({ id, nickname: id }))
const table = (partial: object = {}) => ({ status: "playing" as const, players: seats("a", "b", "c"), present: ["a", "b", "c"], replay: [] as string[], updatedAt: "t1", ...partial })

describe("restartOf", () => {
  it("waits for everybody at the table", () => {
    expect(restartOf(seats("a", "b", "c"), ["a", "b", "c"], ["b"])).toEqual({ agreed: ["b"], waiting: ["a", "c"], without: [], complete: false })
    expect(restartOf(seats("a", "b", "c"), ["a", "b", "c"], ["b", "c", "a"])).toEqual({ agreed: ["a", "b", "c"], waiting: [], without: [], complete: true })
  })

  it("does not wait for an absent player, and needs more than half of the table", () => {
    expect(restartOf(seats("a", "b", "c"), ["a", "b"], ["a", "b"]).complete).toBe(true)
    expect(restartOf(seats("a", "b"), ["a"], ["a"])).toEqual({ agreed: ["a"], waiting: [], without: [], complete: false })
    expect(restartOf(seats("a"), ["a"], ["a"]).complete).toBe(true)
  })

  it("does not ask a player who left, nor count what they said", () => {
    const players = [{ id: "a" }, { id: "b", left: true }, { id: "c" }]
    expect(restartOf(players, ["a", "b", "c"], ["a", "b"])).toEqual({ agreed: ["a"], waiting: ["c"], without: [], complete: false })
  })
})

describe("a new game without a player who went away", () => {
  const votes = ["a", withoutVote("b"), "c"]
  it("counts the table without them", () => {
    expect(restartOf(seats("a", "b", "c"), ["a", "c"], votes)).toEqual({ agreed: ["a", "c"], waiting: [], without: ["b"], complete: true })
  })
  it("asks them when they are back", () => {
    expect(restartOf(seats("a", "b", "c"), ["a", "b", "c"], votes)).toEqual({ agreed: ["a", "c"], waiting: ["b"], without: [], complete: false })
  })
})

describe("a vote on the board", () => {
  it("is open at a table in play only: over, the votes are a rematch's", () => {
    expect(restartOpen(table({ replay: ["a"] }))).toBe(true)
    expect(restartOpen(table())).toBe(false)
    expect(restartOpen(table({ replay: ["a"], status: "over" }))).toBe(false)
  })

  it("is called off when it goes and the game does not move, not when the game starts again", () => {
    expect(restartCalledOff(table({ replay: ["a"] }), table())).toBe(true)
    expect(restartCalledOff(table({ replay: ["a"] }), table({ updatedAt: "t2" }))).toBe(false)
    expect(restartCalledOff(table({ replay: ["a"] }), table({ status: "over" }))).toBe(false)
    expect(restartCalledOff(table(), table())).toBe(false)
  })
})
