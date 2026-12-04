import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import type { Action, State } from "./types"
import {
  fromHand,
  fromPlace,
  handNumbers,
  kinds,
  layout,
  middleNumbers,
  problems,
  refusal,
  revealEnd,
  revealPlace,
  shownNumbers,
  trioNumbersOf,
  turnOf,
  waiting,
} from "./test-utils"

// A table of three: Ana plays first. Her hand [2, 5, 9], Bob's [2, 4, 11], Cleo's [1, 7, 12]; the middle 2, 8, 3, 6
const table = (): State =>
  layout({
    players: ["ana", "bob", "cleo"],
    turn: "ana",
    hands: { ana: [2, 5, 9], bob: [2, 4, 11], cleo: [1, 7, 12] },
    middle: [2, 8, 3, 6],
  })

describe("revealing a card (leaflet p. 3)", () => {
  it("turns any face-down card of the middle face up in its place (A), and the turn goes on", () => {
    const result = revealPlace(table(), "ana", 1)
    expect(result.state.shown).toEqual([{ card: expect.any(Number), place: 1 }])
    expect(shownNumbers(result.state)).toEqual([8])
    expect(middleNumbers(result.state)).toEqual([2, null, 3, 6])
    expect(result.events).toEqual([{ event: { kind: "reveal", by: "ana", from: { place: 1 } } }])
    expect(waiting(result.state)).toEqual(["ana"])
  })

  it("lays the lowest or the highest card of another player's hand face up in front of them (B), at the player's request", () => {
    const low = revealEnd(table(), "ana", "bob", "lowest")
    expect(shownNumbers(low.state)).toEqual([2])
    expect(low.state.shown[0]).toMatchObject({ seat: 1, end: "lowest" })
    expect(handNumbers(low.state, "bob")).toEqual([4, 11])
    expect(low.events).toEqual([{ event: { kind: "reveal", by: "ana", from: { player: "bob", end: "lowest" } } }])
    const high = revealEnd(table(), "ana", "cleo", "highest")
    expect(shownNumbers(high.state)).toEqual([12])
    expect(handNumbers(high.state, "cleo")).toEqual([1, 7])
  })

  it("reveals an end of the player's own hand the same way (B: 'including themselves')", () => {
    const state = fromHand(table(), "ana", "ana", "highest")
    expect(shownNumbers(state)).toEqual([9])
    expect(handNumbers(state, "ana")).toEqual([2, 5])
  })

  it("waits for nobody but the player of the turn: the player asked does nothing (reading 10)", () => {
    expect(waiting(fromHand(table(), "ana", "bob", "lowest"))).toEqual(["ana"])
  })
})

describe("what each card revealed does (leaflet pp. 3–4)", () => {
  it("goes on while one card, or two of one number, are on show: a player cannot stop", () => {
    const state = fromHand(fromPlace(table(), "ana", 0), "ana", "bob", "lowest")
    expect(shownNumbers(state)).toEqual([2, 2])
    expect(waiting(state)).toEqual(["ana"])
  })

  it("ends the turn at once on a number that differs from the one before, and the turn passes clockwise (p. 4; FAQ 1, 4)", () => {
    const first = fromPlace(table(), "ana", 1)
    const result = revealEnd(first, "ana", "bob", "highest")
    expect(kinds(result)).toEqual(["reveal", "miss"])
    expect(result.events[1]).toEqual({ event: { kind: "miss", by: "ana" } })
    expect(turnOf(result.state)).toBe("bob")
    expect(waiting(result.state)).toEqual(["bob"])
  })

  it("ends it on the third card too, when it differs from a pair", () => {
    const pair = fromHand(fromPlace(table(), "ana", 0), "ana", "bob", "lowest")
    const result = revealPlace(pair, "ana", 2)
    expect(kinds(result)).toEqual(["reveal", "miss"])
    expect(shownNumbers(result.state)).toEqual([2, 2, 3])
    expect(turnOf(result.state)).toBe("bob")
  })

  it("keeps the cards of that turn face up until the next player reveals their first card, which puts them back in their places first (p. 4; reading 6)", () => {
    const failedTurn = fromHand(fromPlace(table(), "ana", 1), "ana", "bob", "highest")
    expect(shownNumbers(failedTurn)).toEqual([8, 11])
    expect(middleNumbers(failedTurn)).toEqual([2, null, 3, 6])
    expect(handNumbers(failedTurn, "bob")).toEqual([2, 4])
    const next = fromPlace(failedTurn, "bob", 3)
    expect(middleNumbers(next)).toEqual([2, 8, 3, null])
    expect(handNumbers(next, "bob")).toEqual([2, 4, 11])
    expect(shownNumbers(next)).toEqual([6])
    expect(problems(next, { rigged: true })).toEqual([])
  })

  it("puts a card back in the very place it left, in the middle and in the sorted hand", () => {
    const before = table()
    const failedTurn = fromHand(fromHand(before, "ana", "bob", "lowest"), "ana", "cleo", "lowest")
    const back = fromHand(failedTurn, "bob", "ana", "lowest")
    expect(back.hands[1]).toEqual(before.hands[1])
    expect(back.hands[2]).toEqual(before.hands[2])
    expect(back.middle).toEqual(before.middle)
  })

  it("takes a trio on its third card: the three cards go face up in front of the player, for good, and the turn passes (p. 4)", () => {
    const pair = fromHand(fromPlace(table(), "ana", 0), "ana", "bob", "lowest")
    const result = revealEnd(pair, "ana", "ana", "lowest")
    expect(kinds(result)).toEqual(["reveal", "trio"])
    expect(result.events[1]).toEqual({ event: { kind: "trio", by: "ana", number: 2 } })
    expect(trioNumbersOf(result.state, "ana")).toEqual([2])
    expect(result.state.shown).toEqual([])
    expect(middleNumbers(result.state)).toEqual([null, 8, 3, 6])
    expect(handNumbers(result.state, "ana")).toEqual([5, 9])
    expect(handNumbers(result.state, "bob")).toEqual([4, 11])
    expect(turnOf(result.state)).toBe("bob")
    expect(problems(result.state, { rigged: true })).toEqual([])
  })

  it("passes the turn from the last seat to the first", () => {
    const state = layout({ turn: "cleo", hands: { ana: [1], bob: [2], cleo: [3] }, middle: [4] })
    expect(turnOf(fromHand(fromPlace(state, "cleo", 0), "cleo", "ana", "lowest"))).toBe("ana")
  })
})

describe("what is refused, by code", () => {
  const send = (state: State, action: Record<string, unknown>) => refusal(() => step(state, action as Action))

  it("an action that is not one of the game's, or sent by nobody: INVALID_ACTION", () => {
    const state = table()
    expect(refusal(() => step(state, null as unknown as Action))).toBe("INVALID_ACTION")
    expect(send(state, { type: "flip", playerId: "ana", place: 0 })).toBe("INVALID_ACTION")
    expect(send(state, { type: "reveal", place: 0 })).toBe("INVALID_ACTION")
  })

  it("a player who is not at the table: UNKNOWN_PLAYER; another player than the one of the turn: NOT_YOUR_TURN", () => {
    expect(send(table(), { type: "reveal", playerId: "zoe", place: 0 })).toBe("UNKNOWN_PLAYER")
    expect(send(table(), { type: "reveal", playerId: "bob", place: 0 })).toBe("NOT_YOUR_TURN")
  })

  it("a card named by both a place and a hand, or by neither: INVALID_ACTION", () => {
    expect(send(table(), { type: "reveal", playerId: "ana" })).toBe("INVALID_ACTION")
    expect(send(table(), { type: "reveal", playerId: "ana", place: 0, target: "bob", end: "lowest" })).toBe("INVALID_ACTION")
  })

  it("a place that is not a place of the middle: INVALID_NUMBER", () => {
    for (const place of [-1, 4, 1.5, "0", Number.NaN, null]) expect(send(table(), { type: "reveal", playerId: "ana", place }), String(place)).toBe("INVALID_NUMBER")
  })

  it("a place whose card was won: EMPTY_PLACE; a place whose card is face up in this turn: FACE_UP", () => {
    const won = layout({ hands: { ana: [5] }, middle: [null, 8] })
    expect(send(won, { type: "reveal", playerId: "ana", place: 0 })).toBe("EMPTY_PLACE")
    expect(send(fromPlace(table(), "ana", 0), { type: "reveal", playerId: "ana", place: 0 })).toBe("FACE_UP")
  })

  it("a hand named by something else than an id: INVALID_ACTION; a player who is not at the table: INVALID_TARGET", () => {
    expect(send(table(), { type: "reveal", playerId: "ana", target: 2, end: "lowest" })).toBe("INVALID_ACTION")
    expect(send(table(), { type: "reveal", playerId: "ana", target: null, end: "lowest" })).toBe("INVALID_ACTION")
    expect(send(table(), { type: "reveal", playerId: "ana", target: "zoe", end: "lowest" })).toBe("INVALID_TARGET")
  })

  it("an end that is neither the lowest nor the highest: INVALID_CHOICE, never a card from the middle of a hand (p. 4)", () => {
    for (const end of ["middle", "LOWEST", 0, undefined]) expect(send(table(), { type: "reveal", playerId: "ana", target: "bob", end }), String(end)).toBe("INVALID_CHOICE")
  })

  it("a hand with no card: EMPTY_HAND", () => {
    const state = layout({ hands: { ana: [5], bob: [] }, middle: [8] })
    expect(send(state, { type: "reveal", playerId: "ana", target: "bob", end: "highest" })).toBe("EMPTY_HAND")
  })

  it("anything once the game is over: GAME_OVER", () => {
    const over = layout({ won: { ana: [7] }, hands: { bob: [1] }, middle: [2] })
    expect(GAME.isOver(over)).toBe(true)
    expect(send(over, { type: "reveal", playerId: "ana", place: 0 })).toBe("GAME_OVER")
  })

  it("leaves the state as it was, and never writes to a frozen one, even when the cards of a failed turn would have gone back first", () => {
    const failedTurn = deepFreeze(fromHand(fromPlace(table(), "ana", 1), "ana", "bob", "highest"))
    const copy = structuredClone(failedTurn)
    expect(send(failedTurn, { type: "reveal", playerId: "bob", place: 9 })).toBe("INVALID_NUMBER")
    expect(failedTurn).toEqual(copy)
    expect(() => fromPlace(failedTurn, "bob", 1)).not.toThrow()
    expect(failedTurn).toEqual(copy)
  })

  it("ignores a field that the action does not read", () => {
    const plain = revealPlace(table(), "ana", 2)
    const extra = step(table(), { type: "reveal", playerId: "ana", place: 2, color: "red" } as unknown as Action)
    expect(extra).toEqual(plain)
  })
})
