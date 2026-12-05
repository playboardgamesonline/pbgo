import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { results } from "./results"
import { handNames, idsIn, kinds, layout, newState, play, problems, refusal, rotate, setNames, viewOf, waiting } from "./test-utils"

/** A table of two: Ana and Bob, each with a Play Area 1 (area 0) and a Play Area 2 (area 1). */
const two = (spec: Parameters<typeof layout>[0] = {}) => layout({ players: 2, ...spec })

describe("two players: the table (p. 2)", () => {
  it("takes out the cards with 2, 4 or 5 dots, deals 13 to each, and gives each player two Play Areas", () => {
    const state = newState(2)
    expect(state.hands.map((hand) => hand.length)).toEqual([13, 13])
    expect(state.areas).toEqual([
      [[], []],
      [[], []],
    ])
    expect(viewOf(state, null).areas).toBe(2)
    expect(viewOf(state, null).target).toBe(2)
  })
})

describe("two players: the turns (p. 2)", () => {
  it("go two in a row, Play Area 1 then Play Area 2, the star holder beginning with one turn alone, for their Play Area 2", () => {
    const state = newState(2)
    const star = state.seats[state.turn.seat]!
    const other = state.seats.find((id) => id !== star)!
    const order: string[] = []
    let current = state
    for (let i = 0; i < 6; i++) {
      const { phase } = viewOf(current, null)
      if (phase.kind !== "turn") throw new Error("a turn was expected")
      order.push(`${phase.player} ${phase.area + 1}`)
      current = rotate(current, phase.player)
    }
    expect(order).toEqual([`${star} 2`, `${other} 1`, `${other} 2`, `${star} 1`, `${star} 2`, `${other} 1`])
  })

  it("discard only the set of the Play Area of the turn as it begins", () => {
    const state = two({ hands: { ana: ["9/1"], bob: ["2/4", "3/7"] }, sets: { bob: ["5/7"] }, sets2: { bob: ["8/1", "8/4"] }, turn: { player: "ana", area: 1 } })
    const result = step(state, { type: "rotate", playerId: "ana" })
    expect(kinds(result)).toEqual(["rotate", "discard"])
    expect(result.events[1]!.event).toMatchObject({ kind: "discard", by: "bob", area: 0 })
    expect(setNames(result.state, "bob", 0)).toEqual([])
    expect(setNames(result.state, "bob", 1)).toEqual(["8/1", "8/4"])
    expect(viewOf(result.state, null).phase).toEqual({ kind: "turn", player: "bob", area: 0 })
    expect(problems(result.state)).toEqual([])
  })

  it("lay a set played in the Play Area of the turn (the reading validated for where a set goes)", () => {
    const state = two({ hands: { ana: ["9/1", "6/2", "6/4", "3/7"], bob: ["2/4"] }, turn: { player: "ana", area: 0 } })
    const after = play(state, "ana", ["9/1"])
    expect(setNames(after, "ana", 0)).toEqual(["9/1"])
    expect(setNames(after, "ana", 1)).toEqual([])
    expect(viewOf(after, null).phase).toEqual({ kind: "turn", player: "ana", area: 1 })
    const then = play(after, "ana", ["6/2", "6/4"])
    expect(setNames(then, "ana", 0)).toEqual(["9/1"])
    expect(setNames(then, "ana", 1)).toEqual(["6/2", "6/4"])
    expect(viewOf(then, null).phase).toEqual({ kind: "turn", player: "bob", area: 0 })
    expect(problems(then)).toEqual([])
  })
})

describe("two players: a player's own sets (p. 2)", () => {
  it("conflict with each other: a set played sends back the player's own lower set of the same size, rotated, into their hand", () => {
    const state = two({ hands: { ana: ["9/1", "6/2"], bob: ["2/4"] }, sets2: { ana: ["5/7"] }, turn: { player: "ana", area: 0 } })
    const result = step(state, { type: "play", playerId: "ana", cards: idsIn(state, "ana", ["9/1"]) })
    expect(kinds(result)).toEqual(["play", "beaten"])
    expect(result.events[1]!.event).toMatchObject({ kind: "beaten", owner: "ana", area: 1, to: "hand" })
    expect(setNames(result.state, "ana", 0)).toEqual(["9/1"])
    expect(setNames(result.state, "ana", 1)).toEqual([])
    expect(handNames(result.state, "ana")).toEqual(["6/2", "7/5"])
    expect(problems(result.state)).toEqual([])
  })

  it("block a set that is not higher, the player's own included (SET_TOO_LOW)", () => {
    const state = two({ hands: { ana: ["5/2", "6/2"], bob: ["2/4"] }, sets2: { ana: ["5/7"] }, turn: { player: "ana", area: 0 } })
    expect(refusal(() => play(state, "ana", ["5/2"]))).toBe("SET_TOO_LOW")
    expect(viewOf(state, "ana").me?.moves?.play).toEqual([{ value: 6, sizes: [1] }])
  })

  it("keep the player in the round when their last cards sent their own set back into their hand (the FAQ)", () => {
    const state = two({ hands: { ana: ["9/1"], bob: ["2/4"] }, sets2: { ana: ["5/7"] }, turn: { player: "ana", area: 0 } })
    const after = play(state, "ana", ["9/1"])
    expect(after.finishers).toEqual([])
    expect(handNames(after, "ana")).toEqual(["7/5"])
    expect(waiting(after)).toBe("ana")
    expect(problems(after)).toEqual([])
  })
})

describe("two players: the end (p. 2)", () => {
  it("gives the round at once to the player who plays the last cards from their hand, even on their turn for Play Area 1", () => {
    const state = two({ hands: { ana: ["6/2"], bob: ["2/4", "3/7"] }, turn: { player: "ana", area: 0 } })
    const result = step(state, { type: "play", playerId: "ana", cards: idsIn(state, "ana", ["6/2"]) })
    expect(kinds(result)).toEqual(["play", "finish", "end"])
    expect(result.events[1]!.event).toEqual({ kind: "finish", by: "ana", place: 1, won: 1 })
    expect(result.state.won).toEqual([1, 0])
    expect(viewOf(result.state, null).phase).toEqual({ kind: "between", dealer: "ana", finishers: ["ana"], clock: false })
    expect(problems(result.state)).toEqual([])
  })

  it("gives the game to the first player to win 2 rounds; the other is second", () => {
    const state = two({ hands: { ana: ["2/4", "3/7"], bob: ["6/2"] }, won: { ana: 1, bob: 1 }, turn: { player: "bob", area: 1 } })
    const after = play(state, "bob", ["6/2"])
    expect(GAME.isOver(after)).toBe(true)
    expect(results(after)).toEqual({
      players: [
        { playerId: "bob", total: 2, rank: 1, detail: [{ key: "rounds", points: 2 }] },
        { playerId: "ana", total: 1, rank: 2, detail: [{ key: "rounds", points: 1 }] },
      ],
      winners: ["bob"],
    })
  })
})
