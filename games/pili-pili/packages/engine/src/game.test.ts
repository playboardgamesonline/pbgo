import { engineTextKeys, progressOf } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { layout, newState } from "./test-utils"

// The definition as the platform reads it: its bounds, its actions, its option and the keys of its words, how far a game has come.

describe("the definition", () => {
  it("seats 2 to 8 players and lets clients send the moves of the players only", () => {
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([2, 8])
    expect(GAME.clientActions).toEqual(["bet", "pass", "partner", "play", "swap", "give", "deal"])
    expect(GAME.clientActions).not.toContain("hide")
    expect(GAME.clientActions).not.toContain("show")
    expect(GAME.clientActions).not.toContain("nextRound")
  })

  it("names its words by key: the option of the missions and the lines of the score", () => {
    expect(engineTextKeys(GAME)).toEqual({
      required: ["option.missions.label", "option.missions.choice.all", "option.missions.choice.standard", "option.missions.choice.none", "score.missed", "score.missions", "score.made"],
      optional: ["option.missions.help"],
    })
  })

  it("says how far a game has come: the most Pilis over the 6 that end it", () => {
    expect(progressOf(GAME, newState(3))).toBe(0)
    const s = layout({ hands: [["n-1"], ["n-2"]], sheet: [{ mission: null, bets: [0, 0], tricks: [3, 0], pilis: [3, 0] }] })
    expect(GAME.progress!(s)).toBe(50)
  })

  it("has no deadline with no clock", () => {
    expect(GAME.nextDeadline!(newState(3))).toBeNull()
  })
})
