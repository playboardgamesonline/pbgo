import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { type Layout, cardIn, discardTitles, give, hit, kinds, layout, lineTitles, phaseOf, problems, refusal, statusOf, swap, viewOf, waiting } from "./test-utils"

// "Swap" (booklet page 10, and the publisher's FAQ): swap any two face up cards, either one of your own with another player's, or cards between
// two other players. A Swap can make one player bust, or both.

/** ana hits a Swap; the lines are the test's. */
const holding = (spec: Layout) => hit(layout({ ...spec, deck: ["swap", ...(spec.deck ?? [])] }), "ana")

describe("a Swap", () => {
  it("asks the player who flipped it for two cards of the lines of the players who have not busted (p. 10)", () => {
    const state = holding({ lines: { ana: ["number-2"], bob: ["number-4", "minus-6"], cleo: ["number-9", "number-9"] }, status: { cleo: "busted" } })
    const phase = phaseOf(state, "swap")
    expect(phase).toMatchObject({ player: "ana", card: { type: "swap" } })
    expect(phase.cards).toEqual([cardIn(state, "ana", "number-2"), cardIn(state, "bob", "number-4"), cardIn(state, "bob", "minus-6")])
    expect(waiting(state)).toBe("ana")
  })

  it("exchanges one card of the holder's line with one of another player's: each takes the other's place (p. 10)", () => {
    const state = holding({ lines: { ana: ["number-2", "number-3"], bob: ["number-4", "minus-6"] } })
    const result = step(state, { type: "swap", playerId: "ana", cards: [cardIn(state, "ana", "number-2"), cardIn(state, "bob", "minus-6")] })
    expect(lineTitles(result.state, "ana")).toEqual(["minus-6", "number-3"])
    expect(lineTitles(result.state, "bob")).toEqual(["number-4", "number-2"])
    expect(kinds(result)).toEqual(["swap"])
    expect(result.events[0]!.event).toMatchObject({ kind: "swap", by: "ana", cards: [{ type: "number-2" }, { type: "minus-6" }], players: ["ana", "bob"] })
    expect(discardTitles(result.state)[0]).toBe("swap")
    expect(problems(result.state)).toEqual([])
  })

  it("exchanges two cards of two other players, the order they are named in aside", () => {
    const state = holding({ lines: { ana: ["number-1"], bob: ["number-4"], cleo: ["number-11"] } })
    const swapped = swap(state, "ana", [cardIn(state, "cleo", "number-11"), cardIn(state, "bob", "number-4")])
    expect(lineTitles(swapped, "bob")).toEqual(["number-11"])
    expect(lineTitles(swapped, "cleo")).toEqual(["number-4"])
    expect(lineTitles(swapped, "ana")).toEqual(["number-1"])
  })

  it("can make one player bust, or both (FAQ)", () => {
    const one = holding({ lines: { ana: ["number-1"], bob: ["number-4", "number-9"], cleo: ["number-9", "number-2"] } })
    const bust = swap(one, "ana", [cardIn(one, "bob", "number-4"), cardIn(one, "cleo", "number-2")])
    expect([statusOf(bust, "bob"), statusOf(bust, "cleo")]).toEqual(["active", "active"])
    const both = holding({ lines: { ana: ["number-1"], bob: ["number-4", "number-9"], cleo: ["number-9", "number-4"] } })
    // bob gives a 9 and gets a 4, cleo gives a 4 and gets a 9: two of a number each
    const two = swap(both, "ana", [cardIn(both, "bob", "number-9"), cardIn(both, "cleo", "number-4")])
    expect([statusOf(two, "bob"), statusOf(two, "cleo")]).toEqual(["busted", "busted"])
    expect(two.stats.map((stats) => stats.busts)).toEqual([0, 1, 1])
    expect(problems(two)).toEqual([])
  })

  it("busts a line left with two 13s without the Lucky 13 (open point 7)", () => {
    const state = holding({ lines: { ana: ["number-1"], bob: ["lucky-13", "number-13"], cleo: ["number-13"] } })
    const swapped = swap(state, "ana", [cardIn(state, "bob", "lucky-13"), cardIn(state, "cleo", "number-13")])
    expect(statusOf(swapped, "bob")).toBe("busted")
    expect(statusOf(swapped, "cleo")).toBe("active")
  })

  it("moves the Special Number and Modifier cards too, and their effects with them (pp. 8, 12)", () => {
    const state = holding({ lines: { ana: ["number-12", "number-5"], bob: ["unlucky-7"], cleo: ["zero"] } })
    const swapped = swap(state, "ana", [cardIn(state, "ana", "number-5"), cardIn(state, "bob", "unlucky-7")])
    // the Unlucky 7 that comes to ana's line sends her 12 to the discard pile
    expect(lineTitles(swapped, "ana")).toEqual(["unlucky-7"])
    expect(lineTitles(swapped, "bob")).toEqual(["number-5"])
    expect(problems(swapped)).toEqual([])
  })

  it("can give a line its seventh Number card: a Flip 7 ends the round (open point 9)", () => {
    const state = holding({ lines: { ana: ["number-1", "number-2", "number-3", "number-4", "number-5", "number-6", "minus-2"], bob: ["number-7"] } })
    const swapped = swap(state, "ana", [cardIn(state, "ana", "minus-2"), cardIn(state, "bob", "number-7")])
    expect(swapped.stats[0]).toEqual({ busts: 0, flip7: 1 })
    expect(swapped.rounds).toEqual([[28 + 15, 0, 0]])
  })

  it("refuses two cards of one line, a card of a busted line, one card, three, or junk (INVALID_CHOICE)", () => {
    const state = holding({ lines: { ana: ["number-2", "number-3"], bob: ["number-4", "number-4"], cleo: ["number-11"] }, status: { bob: "busted" } })
    const [a, b] = [cardIn(state, "ana", "number-2"), cardIn(state, "ana", "number-3")]
    const c = cardIn(state, "cleo", "number-11")
    expect(refusal(() => swap(state, "ana", [a, b]))).toBe("INVALID_CHOICE")
    expect(refusal(() => swap(state, "ana", [a, cardIn(state, "bob", "number-4")]))).toBe("INVALID_CHOICE")
    expect(refusal(() => swap(state, "ana", [a]))).toBe("INVALID_CHOICE")
    expect(refusal(() => swap(state, "ana", [a, b, c]))).toBe("INVALID_CHOICE")
    expect(refusal(() => swap(state, "ana", [a, a]))).toBe("INVALID_CHOICE")
    expect(refusal(() => step(state, { type: "swap", playerId: "ana", cards: "both" } as never))).toBe("INVALID_CHOICE")
    expect(refusal(() => give(state, "ana", "cleo"))).toBe("INVALID_ACTION")
  })

  it("swaps the only pair there is with nothing to choose, and is discarded with no effect when fewer than two lines hold a card (p. 11)", () => {
    const only = holding({ lines: { bob: ["number-4"], cleo: ["number-11"] } })
    expect(lineTitles(only, "bob")).toEqual(["number-11"])
    expect(lineTitles(only, "cleo")).toEqual(["number-4"])
    const none = holding({ lines: { bob: ["number-4", "number-5"] } })
    expect(lineTitles(none, "bob")).toEqual(["number-4", "number-5"])
    expect(discardTitles(none)[0]).toBe("swap")
    expect(viewOf(none, null).phase.kind).toBe("turn")
  })
})
