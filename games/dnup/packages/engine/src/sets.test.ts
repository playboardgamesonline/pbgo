import { cardOf, viewLog } from "@pbgo/engine-kit"
import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { handNames, idsIn, kinds, layout, nameOf, play, problems, refusal, rotate, setNames, viewOf } from "./test-utils"
import type { State } from "./types"

/** The hand of the rulebook's examples (p. 1, actions A; p. 2, action D): eight cards, the 1/5 with the star among them. */
const BOOK_HAND = ["1/5", "1/7", "1/10", "3/7", "5/2", "5/7", "8/2", "9/3"]

/** The table of the example of action A (p. 1): at three players, a 1-card set of 7 and a 3-card set of 6 already lie on the table. */
function exampleA(): State {
  return layout({ players: 3, hands: { ana: BOOK_HAND, bob: ["2/4"], cleo: ["2/4"] }, sets: { bob: ["7/4"], cleo: ["6/1", "6/2", "6/3"] }, turn: { player: "ana" } })
}

describe("a set (p. 1)", () => {
  it("is one or more cards of one active value: cards of two values are refused with MIXED_VALUES", () => {
    const state = exampleA()
    expect(refusal(() => play(state, "ana", ["5/2", "8/2"]))).toBe("MIXED_VALUES")
    expect(refusal(() => play(state, "ana", ["1/5", "1/7", "3/7"]))).toBe("MIXED_VALUES")
  })

  it("is named by the ids of cards of the hand: a card that is not there is UNKNOWN_CARD, a list that is not one is INVALID_ACTION", () => {
    const state = exampleA()
    const [bobs] = state.hands[1]!
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: [bobs!] }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: [123] }))).toBe("UNKNOWN_CARD")
    const [eight] = idsIn(state, "ana", ["8/2"])
    for (const cards of [[], [eight, eight], "8", [1.5], null, undefined, [String(eight)]]) {
      expect(refusal(() => step(state, { type: "play", playerId: "ana", cards } as never)), JSON.stringify(cards)).toBe("INVALID_ACTION")
    }
  })

  it("is played face up in front of its player, each card the way up it was held, and leaves the hand", () => {
    const state = exampleA()
    const after = play(state, "ana", ["9/3"])
    expect(setNames(after, "ana")).toEqual(["9/3"])
    expect(handNames(after, "ana")).toEqual(["1/5", "1/7", "1/10", "3/7", "5/2", "5/7", "8/2"])
    expect(problems(after)).toEqual([])
  })

  it("need not hold every card of its value (p. 1, the note): one of the two 5s may be played alone where a set of one may lie", () => {
    const state = layout({ players: 3, hands: { ana: ["5/2", "5/7", "3/9"], bob: ["2/4"], cleo: ["2/4"] }, turn: { player: "ana" } })
    expect(setNames(play(state, "ana", ["5/7"]), "ana")).toEqual(["5/7"])
    expect(handNames(play(state, "ana", ["5/7"]), "ana")).toEqual(["5/2", "3/9"])
  })
})

describe("sets of the same size (p. 1, the example of action A)", () => {
  it("lets a set of one be played only above 7, a set of three only above 6, and a set of any other size whatever its value", () => {
    const state = exampleA()
    // the three 1s: a set of three that is not above 6
    expect(refusal(() => play(state, "ana", ["1/5", "1/7", "1/10"]))).toBe("SET_TOO_LOW")
    // the 3: a set of one that is not above 7
    expect(refusal(() => play(state, "ana", ["3/7"]))).toBe("SET_TOO_LOW")
    // the two 5s: no set of two lies on the table
    expect(setNames(play(state, "ana", ["5/2", "5/7"]), "ana")).toEqual(["5/2", "5/7"])
    // two 1s: no set of two either, so a value of 1 is enough
    expect(setNames(play(state, "ana", ["1/5", "1/7"]), "ana")).toEqual(["1/5", "1/7"])
    // the 8 and the 9: sets of one above 7
    expect(setNames(play(state, "ana", ["8/2"]), "ana")).toEqual(["8/2"])
    expect(setNames(play(state, "ana", ["9/3"]), "ana")).toEqual(["9/3"])
  })

  it("is what the view offers the player of the turn: the sizes of each value that may be played", () => {
    expect(viewOf(exampleA(), "ana").me?.moves?.play).toEqual([
      { value: 1, sizes: [2] },
      { value: 5, sizes: [2] },
      { value: 8, sizes: [1] },
      { value: 9, sizes: [1] },
    ])
  })

  it("needs a strictly higher value: an equal value is refused with SET_TOO_LOW (the FAQ)", () => {
    const state = layout({ players: 3, hands: { ana: ["7/1", "2/5"], bob: ["2/4"], cleo: ["2/4"] }, sets: { bob: ["7/4"] }, turn: { player: "ana" } })
    expect(refusal(() => play(state, "ana", ["7/1"]))).toBe("SET_TOO_LOW")
  })

  it("sends the lower set off the table: back into its owner's hand, each card rotated (the golden rule, p. 1), the higher set in its place", () => {
    const state = exampleA()
    const after = play(state, "ana", ["9/3"])
    expect(setNames(after, "bob")).toEqual([])
    expect(handNames(after, "bob")).toEqual(["2/4", "4/7"])
    expect(setNames(after, "ana")).toEqual(["9/3"])
    // the table holds the new set of one and the set of three, nothing else
    expect(after.areas.flat().filter((set) => set.length > 0).map((set) => set.length).sort()).toEqual([1, 3])
    expect(problems(after)).toEqual([])
  })

  it("gives the cards that go back into a hand new ids, which only their owner reads in the log", () => {
    const state = exampleA()
    const [seven] = state.areas[1]![0]!
    const result = step(state, { type: "play", playerId: "ana", cards: idsIn(state, "ana", ["9/3"]) })
    const after = result.state
    // the turn passes to Bob, whose set was beaten: nothing of his is left to discard
    expect(kinds(result)).toEqual(["play", "beaten"])
    const fresh = after.hands[1]![1]!
    expect(fresh).not.toBe(seven)
    expect(after.ids).not.toContain(seven)
    expect(nameOf(after, fresh)).toBe("4/7")
    // the card is the same: the one card of the box that the old id named, now under the new one
    expect(cardOf(after.ids, fresh)).toBe(cardOf(state.ids, seven!))
    const beaten = (viewer: string | null) => viewLog(result.events, viewer).find((event) => event.kind === "beaten")
    expect(beaten("bob")).toMatchObject({ owner: "bob", to: "hand", fresh: [fresh] })
    for (const viewer of ["ana", "cleo", null]) {
      expect(beaten(viewer), String(viewer)).not.toHaveProperty("fresh")
      expect(JSON.stringify(viewLog(result.events, viewer)), String(viewer)).not.toContain(String(fresh))
    }
    // the cards as they lay are public: the old id, the key, the way up and the value
    expect(beaten("cleo")).toMatchObject({ cards: [{ id: seven, type: "4-7", turned: true, value: 7 }] })
  })

  it("never changes the state it was given, and a refusal leaves it as it was", () => {
    const state = deepFreeze(exampleA())
    expect(() => play(state, "ana", ["9/3"])).not.toThrow()
    expect(refusal(() => play(state, "ana", ["3/7"]))).toBe("SET_TOO_LOW")
    expect(state).toEqual(exampleA())
  })
})

describe("D, rotate the hand (p. 2)", () => {
  it("turns every card of the hand, its active and inactive values swapped, as the example shows", () => {
    const state = layout({ players: 3, hands: { ana: BOOK_HAND, bob: ["2/4"], cleo: ["2/4"] }, turn: { player: "ana" } })
    const after = rotate(state, "ana")
    expect(handNames(after, "ana")).toEqual(["5/1", "7/1", "10/1", "7/3", "2/5", "7/5", "2/8", "3/9"])
    // the same cards under the same ids, in the same order: only their way up changed
    expect(after.hands[0]).toEqual(state.hands[0])
    expect(problems(after)).toEqual([])
  })

  it("is always possible for the player of the turn, and passes the turn", () => {
    const state = exampleA()
    const result = step(state, { type: "rotate", playerId: "ana" })
    expect(kinds(result)).toEqual(["rotate", "discard"])
    expect(result.state.turn).toEqual({ seat: 1, area: 0 })
  })
})
