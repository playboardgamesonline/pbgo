import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { cardIn, discardTitles, give, hit, kinds, layout, lineTitles, problems, refusal, statusOf, stay, take, viewOf, waiting } from "./test-utils"

// "Special Number cards" (booklet page 8 and 9): they can be stolen and swapped; their effect applies when you get them and stops once they
// leave your possession.

describe("The Zero (p. 8)", () => {
  it("makes its holder hit at each of their turns: they cannot stay (MUST_HIT)", () => {
    const state = layout({ lines: { ana: ["zero", "number-12"] } })
    expect(refusal(() => stay(state, "ana"))).toBe("MUST_HIT")
    expect(viewOf(state, null).phase).toEqual({ kind: "turn", player: "ana", canStay: false })
    expect(lineTitles(hit(state, "ana"), "ana")).toHaveLength(3)
  })

  it("scores zero for the round unless the line makes a Flip 7 (open point 5)", () => {
    const state = layout({ lines: { ana: ["zero", "number-12", "number-11"], bob: ["number-4"], cleo: ["number-2"] }, status: { ana: "stayed" }, stack: [{ kind: "turn", player: "bob" }] })
    expect(stay(stay(state, "bob"), "cleo").rounds).toEqual([[0, 4, 2]])
    const flip7 = hit(layout({ lines: { ana: ["zero", "number-1", "number-2", "number-3", "number-4", "number-5"] }, deck: ["number-6"] }), "ana")
    expect(flip7.rounds).toEqual([[21 + 15, 0, 0]])
  })

  it("counts toward the seven cards of a Flip 7 (p. 8)", () => {
    expect(hit(layout({ lines: { ana: ["zero", "number-1", "number-2", "number-3", "number-4", "number-5"] }, deck: ["number-9"] }), "ana").stats[0]).toEqual({ busts: 0, flip7: 1 })
  })

  it("stops working once it leaves the line: stolen from a player, they may stay again (p. 8)", () => {
    // bob holds a Steal played on him and takes the Zero from ana, who has stayed: she keeps her other card
    const state = layout({ lines: { ana: ["zero", "number-9"], bob: ["number-3"] }, status: { ana: "stayed" }, stack: [{ kind: "turn", player: "bob", acted: true }, { kind: "steal", player: "bob" }] })
    const taken = take(state, "bob", cardIn(state, "ana", "zero"))
    expect(lineTitles(taken, "ana")).toEqual(["number-9"])
    expect(lineTitles(taken, "bob")).toEqual(["number-3", "zero"])
    // the Zero now makes bob hit at his turns
    expect(viewOf(taken, null).players[0]!.score).toBe(9)
    expect(viewOf(taken, null).players[1]!.score).toBe(0)
  })

  it("keeps a player who has stayed out of the turns when it comes to them (open point 6)", () => {
    const state = layout({ lines: { ana: ["number-9"], bob: ["zero", "number-4"] }, status: { ana: "stayed" }, stack: [{ kind: "turn", player: "cleo", acted: true }, { kind: "steal", player: "ana" }], dealer: "bob" })
    const taken = take(state, "ana", cardIn(state, "bob", "zero"))
    expect(statusOf(taken, "ana")).toBe("stayed")
    expect(waiting(taken)).not.toBe("ana")
    expect(viewOf(taken, null).players[0]!.score).toBe(0)
  })
})

describe("the Unlucky 7 (p. 8)", () => {
  it("sends every other Number and Modifier card of the line it comes to onto the discard pile: only the 7 is kept", () => {
    const result = step(layout({ lines: { ana: ["number-12", "minus-4", "number-3"] }, deck: ["unlucky-7"] }), { type: "hit", playerId: "ana" })
    expect(lineTitles(result.state, "ana")).toEqual(["unlucky-7"])
    expect(discardTitles(result.state).slice(0, 3)).toEqual(["number-12", "minus-4", "number-3"])
    expect(kinds(result)).toEqual(["draw", "unlucky"])
    expect(result.events[1]!.event).toMatchObject({ kind: "unlucky", by: "ana", cards: [{ type: "number-12" }, { type: "minus-4" }, { type: "number-3" }] })
    expect(problems(result.state)).toEqual([])
  })

  it("never busts its player, even with a 7 in the line, which goes with the rest", () => {
    const state = hit(layout({ lines: { ana: ["number-7", "number-5"] }, deck: ["unlucky-7"] }), "ana")
    expect(statusOf(state, "ana")).toBe("active")
    expect(lineTitles(state, "ana")).toEqual(["unlucky-7"])
  })

  it("lets a 7 that comes after it bust the line (FAQ)", () => {
    expect(statusOf(hit(layout({ lines: { ana: ["unlucky-7"] }, deck: ["number-7"] }), "ana"), "ana")).toBe("busted")
  })

  it("clears the line of a player who steals it, and the line it leaves keeps its cards", () => {
    const state = layout({ lines: { ana: ["number-10", "number-11"], bob: ["unlucky-7"] }, stack: [{ kind: "turn", player: "ana", acted: true }, { kind: "steal", player: "ana" }] })
    const taken = take(state, "ana", cardIn(state, "bob", "unlucky-7"))
    expect(lineTitles(taken, "ana")).toEqual(["unlucky-7"])
    expect(lineTitles(taken, "bob")).toEqual([])
    expect(discardTitles(taken)).toEqual(expect.arrayContaining(["number-10", "number-11"]))
  })

  it("is resolved at once during a Flip Four: the cards that came before are discarded, the flips go on, and the cards set aside stay set aside (p. 8, open point 13)", () => {
    const state = give(hit(layout({ lines: { bob: ["number-2"] }, deck: ["flip-four", "number-9", "minus-6", "unlucky-7", "number-4"] }), "ana"), "ana", "bob")
    // the Flip Four on bob: 9, then the −6 set aside, then the Unlucky 7 (the 2 and the 9 go), then the 4; the −6 is resolved after the four cards
    expect(lineTitles(state, "bob")).toEqual(["unlucky-7", "number-4"])
    expect(viewOf(state, null).phase).toMatchObject({ kind: "target", player: "bob", card: { type: "minus-6" } })
    expect(problems(state)).toEqual([])
  })
})

describe("the Lucky 13 (p. 9)", () => {
  it("lets its line hold one other 13 that both score and count toward the Flip 7, and busts on a third", () => {
    const two = hit(layout({ lines: { ana: ["lucky-13", "number-2"] }, deck: ["number-13"] }), "ana")
    expect(statusOf(two, "ana")).toBe("active")
    expect(viewOf(two, null).players[0]!.score).toBe(28)
    const three = hit(layout({ lines: { ana: ["lucky-13", "number-13"] }, deck: ["number-13"] }), "ana")
    expect(statusOf(three, "ana")).toBe("busted")
  })

  it("lets a line that holds a 13 take it without busting, whichever came first (open point 7)", () => {
    const state = layout({ lines: { ana: ["number-13", "number-6"], bob: ["lucky-13"] }, stack: [{ kind: "turn", player: "ana", acted: true }, { kind: "steal", player: "ana" }] })
    const taken = take(state, "ana", cardIn(state, "bob", "lucky-13"))
    expect(statusOf(taken, "ana")).toBe("active")
    expect(lineTitles(taken, "ana")).toEqual(["number-13", "number-6", "lucky-13"])
  })
})
