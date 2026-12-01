import { cardOf, viewLog } from "@pbgo/engine-kit"
import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { handNames, idsIn, kinds, layout, nameOf, play, problems, refusal, rotate, setNames, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

/** Ana adds `card` of her hand to the set in front of `target`, in `area`. */
const add = (state: State, card: string, target: string, area?: number) => step(state, { type: "add", playerId: "ana", card: idsIn(state, "ana", [card])[0]!, target, ...(area === undefined ? {} : { area }) })
/** Ana takes the set in front of `target`, in `area`. */
const take = (state: State, target: string, area?: number) => step(state, { type: "take", playerId: "ana", target, ...(area === undefined ? {} : { area }) })

describe("B, add 1 card to a set in front of an opponent (p. 2)", () => {
  /** The first example of action B: a 2-card set of 5 and a 1-card set of 3 lie on the table. */
  const first = () =>
    layout({ players: 3, hands: { ana: ["3/7", "5/2", "9/1"], bob: ["2/4"], cleo: ["2/4"] }, sets: { bob: ["5/4", "5/8"], cleo: ["3/4"] }, turn: { player: "ana" } })
  /** The second example: a 1-card set of 5 and a 2-card set of 3. */
  const second = () =>
    layout({ players: 3, hands: { ana: ["5/2", "9/1"], bob: ["2/4"], cleo: ["2/4"] }, sets: { bob: ["5/8"], cleo: ["3/4", "3/6"] }, turn: { player: "ana" } })

  it("refuses a 3 added to the set of 3: a set of two 3s would meet the set of two 5s (ADD_TOO_LOW)", () => {
    expect(refusal(() => add(first(), "3/7", "cleo"))).toBe("ADD_TOO_LOW")
  })

  it("lets a 5 be added to the set of 5, and the two 3s it beats go back to their owner's hand as a 4 and a 6", () => {
    const result = add(second(), "5/2", "bob")
    const after = result.state
    expect(kinds(result)).toEqual(["add", "beaten", "discard"])
    expect(setNames(after, "cleo")).toEqual([])
    expect(handNames(after, "cleo")).toEqual(["2/4", "4/3", "6/3"])
    expect(handNames(after, "ana")).toEqual(["9/1"])
    // the set grew in front of Bob, whose turn comes next: it is his, and it is discarded with him as his turn begins
    expect(result.events[0]!.event).toMatchObject({ kind: "add", by: "ana", target: "bob", area: 0, card: { type: "2-5", value: 5 } })
    expect(result.events[2]!.event).toMatchObject({ kind: "discard", by: "bob", cards: [{ value: 5 }, { value: 5 }] })
    expect(problems(after)).toEqual([])
  })

  it("puts the card in the set, which stays in front of its owner until their turn", () => {
    const state = layout({ players: 4, hands: { ana: ["5/2", "9/1"], bob: ["2/4"], cleo: ["2/4"], dan: ["1/6"] }, sets: { cleo: ["5/8"] }, turn: { player: "ana" } })
    const after = add(state, "5/2", "cleo").state
    expect(setNames(after, "cleo")).toEqual(["5/8", "5/2"])
    expect(waiting(after)).toBe("bob")
    expect(problems(after)).toEqual([])
  })

  it("needs a card of the set's value (VALUE_MISMATCH), one of the hand (UNKNOWN_CARD), and a set of an opponent (INVALID_TARGET)", () => {
    const state = first()
    expect(refusal(() => add(state, "9/1", "bob"))).toBe("VALUE_MISMATCH")
    const [bobs] = state.hands[1]!
    expect(refusal(() => step(state, { type: "add", playerId: "ana", card: bobs!, target: "bob" }))).toBe("UNKNOWN_CARD")
    const own = layout({ players: 3, hands: { ana: ["5/2", "9/1"], bob: ["2/4"], cleo: ["2/4"] }, sets: { ana: ["5/8"] }, turn: { player: "ana" } })
    expect(refusal(() => add(own, "5/2", "ana"))).toBe("INVALID_TARGET")
    expect(refusal(() => add(state, "5/2", "dan"))).toBe("INVALID_TARGET")
    expect(refusal(() => add(state, "5/2", "bob", 1))).toBe("INVALID_TARGET")
    expect(refusal(() => add(state, "5/2", "bob", -1))).toBe("INVALID_TARGET")
    const empty = layout({ players: 3, hands: { ana: ["5/2"], bob: ["2/4"], cleo: ["2/4"] }, turn: { player: "ana" } })
    expect(refusal(() => add(empty, "5/2", "bob"))).toBe("INVALID_TARGET")
  })

  it("names one card by its id and a set by a player id and an area: anything else is INVALID_ACTION", () => {
    const state = first()
    const [five] = idsIn(state, "ana", ["5/2"])
    for (const fields of [{ card: [five], target: "bob" }, { card: String(five), target: "bob" }, { target: "bob" }, { card: five }, { card: five, target: 3 }, { card: five, target: "bob", area: "0" }, { card: five, target: "bob", area: 0.5 }]) {
      expect(refusal(() => step(state, { type: "add", playerId: "ana", ...fields } as never)), JSON.stringify(fields)).toBe("INVALID_ACTION")
    }
  })

  it("can play the last card of a hand: its player is out of cards, with nothing left in front of them", () => {
    const state = layout({ players: 3, hands: { ana: ["5/2"], bob: ["2/4"], cleo: ["2/4", "3/7"] }, sets: { cleo: ["5/8"] }, turn: { player: "ana" } })
    const result = add(state, "5/2", "cleo")
    expect(kinds(result)).toEqual(["add", "finish"])
    expect(result.state.finishers).toEqual([0])
    expect(result.state.won).toEqual([2, 0, 0])
    expect(setNames(result.state, "ana")).toEqual([])
    expect(problems(result.state)).toEqual([])
  })

  it("reaches the set of the first player out of cards, until it is discarded (the reading validated)", () => {
    const state = layout({ players: 3, hands: { bob: ["5/2", "9/1"], cleo: ["2/4"] }, sets: { ana: ["5/8"] }, finishers: ["ana"], won: { ana: 2 }, turn: { player: "bob" } })
    const after = step(state, { type: "add", playerId: "bob", card: idsIn(state, "bob", ["5/2"])[0]!, target: "ana" }).state
    expect(setNames(after, "ana")).toEqual(["5/8", "5/2"])
    expect(problems(after)).toEqual([])
  })

  it("is offered on the player's turn for each set its cards can be added to, with those cards", () => {
    expect(viewOf(second(), "ana").me?.moves?.add).toEqual([{ target: "bob", area: 0, cards: idsIn(second(), "ana", ["5/2"]) }])
    // in the first example the 5 can go to the set of two 5s (no set of three lies on the table), and the 3 cannot go to the set of 3: two 3s would not be above the two 5s
    expect(viewOf(first(), "ana").me?.moves?.add).toEqual([{ target: "bob", area: 0, cards: idsIn(first(), "ana", ["5/2"]) }])
  })
})

describe("C, take a set in front of an opponent (p. 2)", () => {
  /** The example of action C: a set of three 2s lies in front of Bob (four players: the 2/7 has 4 dots). */
  const example = () => layout({ players: 4, hands: { ana: ["9/3"], bob: ["2/4"], cleo: ["2/4"], dan: ["1/6"] }, sets: { bob: ["2/5", "2/7", "2/9"] }, turn: { player: "ana" } })

  it("adds the set to the taker's hand, each card rotated: the three 2s become a 5, a 7 and a 9", () => {
    const result = take(example(), "bob")
    expect(handNames(result.state, "ana")).toEqual(["9/3", "5/2", "7/2", "9/2"])
    expect(setNames(result.state, "bob")).toEqual([])
    expect(kinds(result)).toEqual(["take"])
    expect(problems(result.state)).toEqual([])
  })

  it("gives the cards new ids, which only the taker reads; the others read which cards went", () => {
    const state = example()
    const old = [...state.areas[1]![0]!]
    const result = take(state, "bob")
    const fresh = result.state.hands[0]!.slice(1)
    expect(old.every((id) => !result.state.ids.includes(id))).toBe(true)
    expect(fresh.map((id) => cardOf(result.state.ids, id))).toEqual(old.map((id) => cardOf(state.ids, id)))
    expect(viewLog(result.events, "ana")[0]).toMatchObject({ kind: "take", by: "ana", target: "bob", area: 0, fresh })
    for (const viewer of ["bob", "cleo", "dan", null]) {
      const [event] = viewLog(result.events, viewer)
      expect(event, String(viewer)).not.toHaveProperty("fresh")
      expect(event, String(viewer)).toMatchObject({ kind: "take", cards: old.map((id) => ({ id, value: 2 })) })
    }
    expect(nameOf(result.state, fresh[0]!)).toBe("5/2")
  })

  it("never reaches the taker's own set, an empty area or a player who is not at the table (INVALID_TARGET), and a target is a player id (INVALID_ACTION)", () => {
    const state = layout({ players: 4, hands: { ana: ["9/3"], bob: ["2/4"], cleo: ["2/4"], dan: ["1/6"] }, sets: { ana: ["6/2"], bob: ["2/5", "2/7"] }, turn: { player: "ana" } })
    expect(refusal(() => take(state, "ana"))).toBe("INVALID_TARGET")
    expect(refusal(() => take(state, "cleo"))).toBe("INVALID_TARGET")
    expect(refusal(() => take(state, "stranger"))).toBe("INVALID_TARGET")
    expect(refusal(() => take(state, "bob", 1))).toBe("INVALID_TARGET")
    expect(refusal(() => step(state, { type: "take", playerId: "ana" } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, { type: "take", playerId: "ana", target: ["bob"] } as never))).toBe("INVALID_ACTION")
  })

  it("can take the set of the first player out of cards, until it is discarded (the reading validated)", () => {
    const state = layout({ players: 3, hands: { bob: ["9/1"], cleo: ["2/4"] }, sets: { ana: ["5/8"] }, finishers: ["ana"], won: { ana: 2 }, turn: { player: "bob" } })
    const after = step(state, { type: "take", playerId: "bob", target: "ana" }).state
    expect(handNames(after, "bob")).toEqual(["9/1", "8/5"])
    expect(setNames(after, "ana")).toEqual([])
    expect(problems(after)).toEqual([])
  })

  it("is offered for every set in front of an opponent", () => {
    expect(viewOf(example(), "ana").me?.moves?.take).toEqual([{ target: "bob", area: 0 }])
  })
})

describe("two players: B and C reach only the other player's sets (p. 2, the FAQ)", () => {
  const two = () =>
    layout({ players: 2, hands: { ana: ["5/2", "9/1"], bob: ["2/4", "6/4"] }, sets: { bob: ["5/8"] }, sets2: { ana: ["8/1", "8/3", "8/4"], bob: ["7/1", "7/3"] }, turn: { player: "ana", area: 0 } })

  it("refuses the player's own set in their other Play Area", () => {
    expect(refusal(() => add(two(), "5/2", "ana", 1))).toBe("INVALID_TARGET")
    expect(refusal(() => take(two(), "ana", 1))).toBe("INVALID_TARGET")
  })

  it("reaches either of the other player's Play Areas", () => {
    const taken = take(two(), "bob", 1).state
    expect(handNames(taken, "ana")).toEqual(["5/2", "9/1", "1/7", "3/7"])
    expect(viewOf(two(), "ana").me?.moves?.take).toEqual([
      { target: "bob", area: 0 },
      { target: "bob", area: 1 },
    ])
  })

  it("lets a grown set of the other player send back the adder's own set of its new size, which keeps them in the round", () => {
    const state = layout({ players: 2, hands: { ana: ["5/2"], bob: ["2/4", "3/7"] }, sets: { bob: ["5/8"] }, sets2: { ana: ["4/6", "4/2"] }, turn: { player: "ana", area: 0 } })
    const result = add(state, "5/2", "bob")
    // her own set of two 4s goes back to her hand, and her turn for Play Area 2 follows, with nothing left there to discard
    expect(kinds(result)).toEqual(["add", "beaten"])
    expect(result.events[1]!.event).toMatchObject({ kind: "beaten", owner: "ana", area: 1, to: "hand" })
    expect(handNames(result.state, "ana")).toEqual(["6/4", "2/4"])
    expect(viewOf(result.state, null).phase).toEqual({ kind: "turn", player: "ana", area: 1 })
    expect(result.state.finishers).toEqual([])
    expect(problems(result.state)).toEqual([])
  })
})

describe("every action", () => {
  it("leaves the state it was given as it was, refused or not", () => {
    const state = deepFreeze(layout({ players: 3, hands: { ana: ["5/2", "9/1", "3/7"], bob: ["2/4"], cleo: ["2/4"] }, sets: { bob: ["5/8"], cleo: ["3/4", "3/6"] }, turn: { player: "ana" } }))
    const copy = structuredClone(state)
    expect(() => add(state, "5/2", "bob")).not.toThrow()
    expect(() => take(state, "cleo")).not.toThrow()
    expect(() => play(state, "ana", ["9/1"])).not.toThrow()
    expect(() => rotate(state, "ana")).not.toThrow()
    expect(refusal(() => add(state, "9/1", "bob"))).toBe("VALUE_MISMATCH")
    expect(state).toEqual(copy)
  })
})
