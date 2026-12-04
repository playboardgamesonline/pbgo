import { engineTextKeys, isSharedErrorCode, progressOf } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { SPICY } from "./options"
import { CLIENT_ACTIONS, TRIO_ERROR_CODES } from "./types"
import { fromHand, fromPlace, layout, newState, players, seedOf, turnOf } from "./test-utils"

describe("the definition", () => {
  it("is Trio, for 3 to 6 players, with one action and one option, the mode, off", () => {
    expect(GAME.id).toBe("trio")
    expect(GAME.name).toBe("Trio")
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([3, 6])
    expect([...GAME.clientActions]).toEqual(["reveal"])
    expect(CLIENT_ACTIONS).toBe(GAME.clientActions)
    expect(GAME.options).toEqual({ [SPICY]: { type: "boolean", defaultValue: false } })
  })

  it("lists one line of the score, a trio won, and names its words by key: the option's label and help, the line's words", () => {
    expect(GAME.scoreLines).toEqual(["trio"])
    expect(engineTextKeys(GAME)).toEqual({ required: ["option.spicy.label", "score.trio"], optional: ["option.spicy.help"] })
  })

  it("lists every code it refuses with once, the shared ones and its own three", () => {
    expect(new Set(TRIO_ERROR_CODES).size).toBe(TRIO_ERROR_CODES.length)
    expect(TRIO_ERROR_CODES.filter((code) => !isSharedErrorCode(code))).toEqual(["EMPTY_PLACE", "FACE_UP", "EMPTY_HAND"])
  })

  it("sets up through `setupStep`, whose state is `setup`'s", () => {
    const args = { players: players(4), options: {}, seed: seedOf(5) }
    expect(GAME.setupStep!(args).state).toEqual(GAME.setup(args))
  })

  it("plays an action through `step`, whose state is `apply`'s", () => {
    const state = newState(3, seedOf(1))
    const action = { type: "reveal", playerId: turnOf(state), place: 2 } as const
    expect(step(state, action).state).toEqual(GAME.apply(state, action))
  })

  it("plays for an absent player through `autoPlayStep`, whose state is `autoPlayFor`'s", () => {
    const state = newState(5, seedOf(2))
    expect(GAME.autoPlayStep!(state, turnOf(state)).state).toEqual(GAME.autoPlayFor!(state, turnOf(state)))
  })
})

describe("how far the game has come", () => {
  it("is the leader's trios over the three that win in the Simple mode", () => {
    expect(GAME.progress!(newState(3))).toBe(0)
    expect(GAME.progress!(layout({ won: { bob: [4] }, hands: { ana: [1] }, middle: [2] }))).toBeCloseTo(100 / 3)
    expect(GAME.progress!(layout({ won: { bob: [4], cleo: [2, 9] }, hands: { ana: [1] }, middle: [3] }))).toBeCloseTo(200 / 3)
  })

  it("is half the way once a player holds a trio in the Spicy mode, the next one connected to it winning", () => {
    expect(GAME.progress!(layout({ spicy: true, hands: { ana: [1] }, middle: [2] }))).toBe(0)
    expect(GAME.progress!(layout({ spicy: true, won: { bob: [4] }, hands: { ana: [1] }, middle: [2] }))).toBe(50)
    expect(GAME.progress!(layout({ spicy: true, won: { bob: [4, 1, 2] }, hands: { ana: [5] }, middle: [6] }))).toBe(50)
  })

  it("reaches 100 once the game is over, and stays under it before", () => {
    const over = layout({ won: { ana: [7] }, hands: { bob: [1] }, middle: [2] })
    expect(progressOf(GAME, over)).toBe(100)
    const twoTrios = fromHand(fromPlace(layout({ won: { ana: [4, 5] }, hands: { ana: [1], bob: [2] }, middle: [3, 6] }), "ana", 0), "ana", "bob", "lowest")
    expect(progressOf(GAME, twoTrios)).toBeLessThan(100)
  })
})
