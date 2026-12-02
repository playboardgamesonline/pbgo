import { describe, expect, it } from "vitest"
import { type CardNumber, dealOf } from "./catalogue"
import type { State } from "./types"
import { fromHand, fromPlace, layout, middleNumbers, newState, refusal, seedOf, shownNumbers, trioNumbersOf, turnOf, waiting } from "./test-utils"

// Ana's turn at a table of three; the middle is named in each test
const at = (middle: (number | null)[], hands: Record<string, number[]> = { ana: [1], bob: [2], cleo: [12] }): State =>
  layout({ players: ["ana", "bob", "cleo"], turn: "ana", hands: hands as Record<string, CardNumber[]>, middle: middle as (CardNumber | null)[] })

describe("the middle of the table (leaflet pp. 2–3; FAQ 10; open point 3)", () => {
  it("lets any of its face-down cards be turned up, at any place, on any table", () => {
    for (const n of [3, 4, 5, 6]) {
      const state = newState(n, seedOf(n))
      for (let place = 0; place < dealOf(n).middle; place++) {
        const after = fromPlace(state, turnOf(state), place)
        expect(after.shown).toEqual([{ card: state.middle[place], place }])
      }
    }
  })

  it("gives two of its cards in one turn, or three when the first two match (FAQ 10)", () => {
    const two = fromPlace(fromPlace(at([4, 9, 4, 4]), "ana", 0), "ana", 1)
    expect(shownNumbers(two)).toEqual([4, 9])
    expect(turnOf(two)).toBe("bob")
    const three = fromPlace(fromPlace(fromPlace(at([4, 9, 4, 4]), "ana", 0), "ana", 2), "ana", 3)
    expect(trioNumbersOf(three, "ana")).toEqual([4])
  })

  it("turns a card back face down in its own place when a turn fails, and no card of the middle ever moves (open point 3)", () => {
    const before = at([5, 6, 7, 8])
    const failedTurn = fromPlace(fromPlace(before, "ana", 2), "ana", 1)
    expect(middleNumbers(failedTurn)).toEqual([5, null, null, 8])
    const next = fromHand(failedTurn, "bob", "bob", "lowest")
    expect(next.middle).toEqual(before.middle)
  })

  it("leaves the place of a card won empty for the rest of the game, the cards around it in their places (open point 3)", () => {
    const won = fromPlace(fromHand(fromHand(at([10, 3, 9], { ana: [10], bob: [10, 11], cleo: [1] }), "ana", "ana", "lowest"), "ana", "bob", "lowest"), "ana", 0)
    expect(trioNumbersOf(won, "ana")).toEqual([10])
    expect(middleNumbers(won)).toEqual([null, 3, 9])
    expect(won.middle).toHaveLength(3)
    expect(refusal(() => fromPlace(won, "bob", 0))).toBe("EMPTY_PLACE")
    expect(waiting(fromPlace(fromPlace(won, "bob", 2), "bob", 1))).toEqual(["cleo"])
  })

  it("refuses a card already face up in this turn (FACE_UP) and a place that is not one of its places (INVALID_NUMBER)", () => {
    const one = fromPlace(at([6, 6, 2]), "ana", 0)
    expect(refusal(() => fromPlace(one, "ana", 0))).toBe("FACE_UP")
    expect(refusal(() => fromPlace(one, "ana", 3))).toBe("INVALID_NUMBER")
    expect(refusal(() => fromPlace(one, "ana", -1))).toBe("INVALID_NUMBER")
  })
})
