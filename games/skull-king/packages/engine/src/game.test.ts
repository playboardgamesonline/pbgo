import { engineTextKeys, isSharedErrorCode, playOn, setupOf, stepOf } from "@pbgo/engine-kit"
import { reorderKeys, thrownErrorCodes } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import { MAX_PLAYERS, MIN_PLAYERS } from "./setup"
import { bidAll, newState, players, seedOf, waiting } from "./test-utils"
import { CLIENT_ACTIONS, SKULL_KING_ERROR_CODES } from "./types"

describe("the definition", () => {
  it("names the game, its table and its actions", () => {
    expect(GAME.id).toBe("skull-king")
    expect(GAME.name).toBe("Skull King")
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([MIN_PLAYERS, MAX_PLAYERS])
    expect(GAME.clientActions).toEqual(CLIENT_ACTIONS)
    expect(GAME.options).toEqual({})
  })

  it("lists its lines of score as keys, whose words are the game's Sanity (reading 12)", () => {
    expect(GAME.scoreLines).toEqual(["bids", "bonus", "made"])
    expect(engineTextKeys(GAME)).toEqual({ required: ["score.bids", "score.bonus", "score.made"], optional: [] })
  })

  it("refuses with the codes of its list only, each listed once", () => {
    expect(new Set(SKULL_KING_ERROR_CODES).size).toBe(SKULL_KING_ERROR_CODES.length)
    const { codes, dynamic } = thrownErrorCodes(new URL(".", import.meta.url))
    expect(dynamic).toEqual([])
    for (const code of codes.keys()) expect(SKULL_KING_ERROR_CODES as readonly string[], code).toContain(code)
    expect(SKULL_KING_ERROR_CODES.filter((code) => !isSharedErrorCode(code))).toEqual(["MUST_FOLLOW_SUIT"])
  })
})

describe("the hooks agree", () => {
  it("sets up with setupStep what setup gives, and says the deal of round 1", () => {
    const args = { players: players(4), options: {}, seed: 12 }
    const opened = setupOf(GAME, args)
    expect(opened.state).toEqual(GAME.setup(args))
    expect(opened.events.map((entry) => entry.event.kind)).toEqual(["round"])
  })

  it("plays with apply what step gives, and plays for an absent player with autoPlayStep what autoPlayFor gives", () => {
    let s = newState(3, seedOf(1))
    for (let i = 0; i < 40 && !GAME.isOver(s); i++) {
      const [who] = waiting(s)
      const stepped = autoPlayStep(s, who!)
      expect(stepped.state).toEqual(autoPlayFor(s, who!))
      s = stepped.state
    }
    const t = bidAll(newState(3, seedOf(2)))
    const action = { type: "play" as const, playerId: waiting(t)[0]!, card: t.hands[t.seats.indexOf(waiting(t)[0]!)]![0]! }
    expect(GAME.apply(t, action)).toEqual(stepOf(GAME, t, action).state)
  })

  it("plays the same once jsonb has reordered the keys of the state", () => {
    let s = newState(5, seedOf(3))
    for (let i = 0; i < 60; i++) {
      const [who] = waiting(s)
      expect(autoPlayFor(reorderKeys(s), who!)).toEqual(autoPlayFor(s, who!))
      s = autoPlayFor(s, who!)
    }
  })
})

describe("progress", () => {
  it("goes from 0 to 100 over ten rounds and never goes back", () => {
    let s = newState(4, seedOf(4))
    let before = GAME.progress!(s)
    expect(before).toBe(0)
    while (!GAME.isOver(s)) {
      s = playOn(GAME, s, 1)
      const now = GAME.progress!(s)
      expect(now).toBeGreaterThanOrEqual(before)
      expect(now).toBeLessThanOrEqual(100)
      before = now
    }
    expect(GAME.progress!(s)).toBe(100)
  })
})
