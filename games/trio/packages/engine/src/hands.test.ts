import { describe, expect, it } from "vitest"
import type { CardNumber } from "./catalogue"
import type { End, State } from "./types"
import { fromHand, fromPlace, handNumbers, layout, problems, refusal, shownNumbers, trioNumbersOf, turnOf, waiting } from "./test-utils"

// Ana's turn at a table of three; the hands are named in each test
const at = (hands: Record<string, number[]>, middle: (number | null)[] = [3, 8]): State =>
  layout({ players: ["ana", "bob", "cleo"], turn: "ana", hands: hands as Record<string, CardNumber[]>, middle: middle as (CardNumber | null)[] })

const ask = (state: State, target: string, end: End) => fromHand(state, "ana", target, end)

describe("the hands (leaflet p. 4; FAQ, general)", () => {
  it("give only their two ends: once the lowest is out, the next lowest is the lowest (a card inside a hand comes out once the cards on one side of it are gone)", () => {
    const state = ask(at({ bob: [2, 5, 5, 9] }), "bob", "lowest")
    expect(shownNumbers(state)).toEqual([2])
    expect(handNumbers(state, "bob")).toEqual([5, 5, 9])
  })

  it("give a hand of one card at both of its ends: its lowest and its highest are the same card", () => {
    const low = ask(at({ bob: [7] }), "bob", "lowest")
    const high = ask(at({ bob: [7] }), "bob", "highest")
    expect(low.shown[0]!.card).toBe(high.shown[0]!.card)
    expect(handNumbers(low, "bob")).toEqual([])
  })

  it("give two copies of their highest one after the other, one request each, and the same action may be repeated (p. 4; FAQ 9)", () => {
    const once = ask(at({ bob: [1, 9, 9] }), "bob", "highest")
    expect(shownNumbers(once)).toEqual([9])
    expect(handNumbers(once, "bob")).toEqual([1, 9])
    const twice = ask(once, "bob", "highest")
    expect(shownNumbers(twice)).toEqual([9, 9])
    expect(handNumbers(twice, "bob")).toEqual([1])
    expect(waiting(twice)).toEqual(["ana"])
  })

  it("mix with the middle and with the other hands in any order: the highest of one player, the lowest of another, a card of the middle (p. 5; FAQ 11)", () => {
    const state = fromPlace(ask(ask(at({ bob: [1, 6], cleo: [6, 11] }, [6, 2]), "bob", "highest"), "cleo", "lowest"), "ana", 0)
    expect(trioNumbersOf(state, "ana")).toEqual([6])
    expect(handNumbers(state, "bob")).toEqual([1])
    expect(handNumbers(state, "cleo")).toEqual([11])
  })

  it("take a card back into its place in the sorted hand when a turn fails, and stay sorted for the whole game (p. 4)", () => {
    const before = at({ ana: [4], bob: [2, 5, 9], cleo: [1, 12] })
    const failedTurn = fromPlace(ask(before, "bob", "highest"), "ana", 0)
    expect(handNumbers(failedTurn, "bob")).toEqual([2, 5])
    const next = fromHand(failedTurn, "bob", "cleo", "highest")
    expect(handNumbers(next, "bob")).toEqual([2, 5, 9])
    expect(next.hands[1]).toEqual(before.hands[1])
    expect(problems(next, { rigged: true })).toEqual([])
  })

  it("take back the player's own cards the same way: a card of one's own hand is out of it only until the turn ends", () => {
    const before = at({ ana: [3, 10], bob: [5] })
    const failedTurn = ask(fromHand(before, "ana", "ana", "lowest"), "bob", "lowest")
    expect(handNumbers(failedTurn, "ana")).toEqual([10])
    expect(handNumbers(fromPlace(failedTurn, "bob", 1), "ana")).toEqual([3, 10])
  })

  it("refuse a hand with no card, even one whose cards are on show in this turn: EMPTY_HAND", () => {
    expect(refusal(() => ask(at({ bob: [] }), "bob", "lowest"))).toBe("EMPTY_HAND")
    const out = ask(at({ bob: [4] }, [4, 8]), "bob", "lowest")
    expect(refusal(() => ask(out, "bob", "highest"))).toBe("EMPTY_HAND")
  })

  it("leave a player who has no card left to play their turn, with the middle and the others' hands (p. 4; FAQ 7)", () => {
    const state = at({ ana: [], bob: [8, 12], cleo: [3, 8] }, [8, 1])
    expect(waiting(state)).toEqual(["ana"])
    const after = ask(ask(fromPlace(state, "ana", 0), "bob", "lowest"), "cleo", "highest")
    expect(trioNumbersOf(after, "ana")).toEqual([8])
    expect(turnOf(after)).toBe("bob")
  })
})
