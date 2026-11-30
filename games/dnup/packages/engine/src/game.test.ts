import { isDeepStrictEqual } from "node:util"
import { createRng, engineTextKeys, isSharedErrorCode, progressOf, waitingPlayers } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import { setupGame, setupStep } from "./setup"
import { layout, newState, players, play, randomAction, seedOf } from "./test-utils"
import { CLIENT_ACTIONS, DNUP_ERROR_CODES } from "./types"

describe("the definition", () => {
  it("is dnup for 2 to 5 players, with no option and no word of its own", () => {
    expect(GAME.id).toBe("dnup")
    expect(GAME.name).toBe("dnup")
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([2, 5])
    expect(GAME.options).toEqual({})
    expect(GAME.scoreLines).toEqual(["tokens", "rounds"])
    // the words of the two lines of the score are the game's Sanity's, `score.tokens` and `score.rounds`
    expect(engineTextKeys(GAME)).toEqual({ required: ["score.tokens", "score.rounds"], optional: [] })
  })

  it("lets a client send the actions of a player, each once", () => {
    expect(GAME.clientActions).toEqual(CLIENT_ACTIONS)
    expect(new Set(GAME.clientActions).size).toBe(GAME.clientActions.length)
  })

  it("lists every code it refuses with once, the shared ones and the game's own", () => {
    expect(new Set(DNUP_ERROR_CODES).size).toBe(DNUP_ERROR_CODES.length)
    expect(DNUP_ERROR_CODES.filter((code) => !isSharedErrorCode(code))).toEqual(["MIXED_VALUES", "SET_TOO_LOW", "VALUE_MISMATCH", "ADD_TOO_LOW"])
  })

  it("can play for an absent player and says what each move did", () => {
    expect(GAME.waitingFor).toBeDefined()
    expect(GAME.autoPlayFor).toBeDefined()
    expect(GAME.step).toBeDefined()
    expect(GAME.autoPlayStep).toBeDefined()
    expect(GAME.setupStep).toBeDefined()
  })
})

describe("the hooks agree", () => {
  it("`setupStep` sets up what `setup` does", () => {
    for (const n of [2, 3, 4, 5]) expect(setupStep({ players: players(n), seed: seedOf(n) }).state).toEqual(setupGame({ players: players(n), seed: seedOf(n) }))
  })

  it("`apply` gives the state of `step`, and `autoPlayFor` the state of `autoPlayStep`, move after move", () => {
    for (const n of [2, 3, 4, 5]) {
      const rng = createRng(seedOf(20 + n))
      let state = newState(n, seedOf(30 + n))
      for (let i = 0; i < 60 && !GAME.isOver(state); i++) {
        const action = randomAction(state, rng)
        expect(GAME.apply(state, action)).toEqual(step(state, action).state)
        const [who] = waitingPlayers(GAME, state)
        expect(autoPlayStep(state, who!).state).toEqual(autoPlayFor(state, who!))
        state = step(state, action).state
      }
    }
  })

  it("play the same once the database has reordered the keys of the state, and wait for the same player", () => {
    for (const n of [2, 3, 4, 5]) {
      const rng = createRng(seedOf(40 + n))
      let state = newState(n, seedOf(50 + n))
      for (let i = 0; i < 40 && !GAME.isOver(state); i++) {
        const stored = reorderKeys(state)
        expect(GAME.waitingFor!(stored)).toEqual(GAME.waitingFor!(state))
        const action = randomAction(state, rng)
        expect(isDeepStrictEqual(step(stored, action).state, step(state, action).state)).toBe(true)
        state = step(state, action).state
      }
    }
  })
})

describe("how far the game has come", () => {
  it("is the best player's letter tokens, or rounds, over what wins", () => {
    const at = (won: Record<string, number>): number => GAME.progress!(layout({ players: 3, hands: { ana: ["9/1"], bob: ["2/4"], cleo: ["2/4"] }, won }))
    expect(at({})).toBe(0)
    expect(at({ bob: 1 })).toBe(25)
    expect(at({ ana: 3, bob: 2 })).toBe(75)
    expect(GAME.progress!(layout({ players: 2, hands: { ana: ["9/1"], bob: ["2/4"] }, won: { bob: 1 } }))).toBe(50)
  })

  it("is 100 once the game is over, and never more than 99 before", () => {
    const state = layout({ players: 3, hands: { ana: ["6/2"], bob: ["9/1"], cleo: ["3/7"] }, won: { ana: 3 }, turn: { player: "ana" } })
    expect(progressOf(GAME, state)).toBe(75)
    expect(progressOf(GAME, play(state, "ana", ["6/2"]))).toBe(100)
  })
})
