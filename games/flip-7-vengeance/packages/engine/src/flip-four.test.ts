import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { type Layout, decisionOf, discardTitles, give, hit, kinds, layout, lineTitles, problems, statusOf, viewOf, waiting } from "./test-utils"
import type { CardKey } from "./catalogue"

// "Flip Four!" (booklet pages 10 and 11, and the publisher's FAQ): force any player to accept the next four cards, flipping them one at a time.
// Stop if the player makes a Flip 7 or busts. Every card counts toward the four; an Action or Modifier card is resolved, in order, after the
// four cards are drawn, as long as the player has not busted.

/** ana hits a Flip Four and plays it on `target`; the cards after it are the deck of the test. */
function flipFour(target: string, deck: readonly CardKey[], spec: Layout = {}) {
  return step(hit(layout({ ...spec, deck: ["flip-four", ...deck] }), "ana"), { type: "target", playerId: "ana", target })
}

describe("a Flip Four", () => {
  it("makes the player it is played on take the next four cards, one at a time (p. 10)", () => {
    const result = flipFour("bob", ["number-1", "number-2", "number-3", "number-4", "number-5"])
    expect(lineTitles(result.state, "bob")).toEqual(["number-1", "number-2", "number-3", "number-4"])
    expect(kinds(result)).toEqual(["play", "draw", "draw", "draw", "draw"])
    expect(result.events.slice(1).every(({ event }) => event.kind === "draw" && event.by === "bob" && event.how === "flip")).toBe(true)
    // the Flip Four is used: it goes to the discard pile, and bob is still active (only a Just One More makes a player stay)
    expect(discardTitles(result.state)[0]).toBe("flip-four")
    expect(statusOf(result.state, "bob")).toBe("active")
    expect(waiting(result.state)).toBe("bob")
    expect(problems(result.state)).toEqual([])
  })

  it("counts every card toward the four and sets the Action and Modifier cards aside, resolved after the four cards, in the order they came (p. 11, FAQ)", () => {
    const state = flipFour("bob", ["minus-2", "number-6", "discard", "number-8", "number-9"]).state
    expect(lineTitles(state, "bob")).toEqual(["number-6", "number-8"])
    // the −2 first: bob plays it where he likes, then the Discard
    expect(decisionOf(state)).toMatchObject({ player: "bob", card: { type: "minus-2" } })
    const next = give(state, "bob", "cleo")
    expect(viewOf(next, null).phase).toMatchObject({ kind: "discard", player: "bob", card: { type: "discard" } })
    expect(problems(next)).toEqual([])
  })

  it("shows the cards set aside in front of the player while they wait", () => {
    const state = flipFour("bob", ["minus-2", "number-6", "minus-4", "number-8", "number-9"]).state
    expect(viewOf(state, null).players[1]!.held.map((face) => face.type)).toEqual(["minus-4"])
    expect(viewOf(state, null).phase).toMatchObject({ kind: "target", card: { type: "minus-2" } })
  })

  it("stops at once when the player busts, and the cards set aside are discarded unresolved (p. 11)", () => {
    const result = flipFour("bob", ["minus-6", "number-5", "number-5", "number-9"], { lines: { bob: ["number-1"] } })
    expect(statusOf(result.state, "bob")).toBe("busted")
    expect(lineTitles(result.state, "bob")).toEqual(["number-1", "number-5", "number-5"])
    expect(kinds(result)).toEqual(["play", "draw", "draw", "draw", "bust", "discarded"])
    expect(discardTitles(result.state).slice(0, 2)).toEqual(["flip-four", "minus-6"])
    expect(viewOf(result.state, null).deck.size).toBe(result.state.deck.length)
    expect(problems(result.state)).toEqual([])
  })

  it("stops at once on a Flip 7, which ends the round: the cards set aside go to the discard pile with the cards of the round (pp. 4, 11; open point 14)", () => {
    const result = flipFour("bob", ["minus-10", "number-6", "number-7"], { lines: { bob: ["number-1", "number-2", "number-3", "number-4", "number-5"] } })
    expect(kinds(result)).toContain("flip7")
    expect(result.state.rounds).toEqual([[0, 28 + 15, 0]])
    expect(discardTitles(result.state)).toEqual(expect.arrayContaining(["minus-10", "flip-four"]))
    expect(lineTitles(result.state, "bob")).not.toContain("minus-10")
    expect(problems(result.state)).toEqual([])
  })

  it("is taken the same way by a player who has stayed, who stays out of the turns after it (FAQ)", () => {
    const state = flipFour("bob", ["number-6", "number-7", "number-8", "number-9"], { lines: { bob: ["number-2"] }, status: { bob: "stayed" } }).state
    expect(lineTitles(state, "bob")).toEqual(["number-2", "number-6", "number-7", "number-8", "number-9"])
    expect(statusOf(state, "bob")).toBe("stayed")
    expect(waiting(state)).toBe("cleo")
  })

  it("resolves every card set aside, even after one of them made the player bust: a Just One More played on themselves gives one more card (FAQ, open point 15)", () => {
    // bob's four cards: the Just One More, the 4, the −8, the 6; he plays the Just One More on himself and takes a 4: busted, he still plays the −8
    const state = flipFour("bob", ["just-one-more", "number-4", "minus-8", "number-6", "number-4"]).state
    expect(decisionOf(state)).toMatchObject({ player: "bob", card: { type: "just-one-more" } })
    const busted = give(state, "bob", "bob")
    expect(statusOf(busted, "bob")).toBe("busted")
    expect(decisionOf(busted)).toMatchObject({ player: "bob", card: { type: "minus-8" }, targets: ["ana", "cleo"] })
    const done = give(busted, "bob", "ana")
    expect(lineTitles(done, "ana")).toEqual(["minus-8"])
    expect(problems(done)).toEqual([])
  })

  it("can be played on the player who flipped it, whose turn ends after it", () => {
    const state = flipFour("ana", ["number-6", "number-7", "number-8", "number-9"]).state
    expect(lineTitles(state, "ana")).toEqual(["number-6", "number-7", "number-8", "number-9"])
    expect(waiting(state)).toBe("bob")
  })

  it("set aside in another Flip Four, makes its player take four more cards after the first four, then the rest is resolved", () => {
    const state = flipFour("bob", ["flip-four", "number-1", "number-2", "minus-2", "number-3", "number-4", "number-5", "number-6"]).state
    // the second Flip Four was set aside: bob plays it first, on himself
    expect(decisionOf(state)).toMatchObject({ player: "bob", card: { type: "flip-four" } })
    const again = give(state, "bob", "bob")
    expect(lineTitles(again, "bob")).toEqual(["number-1", "number-2", "number-3", "number-4", "number-5", "number-6"])
    expect(decisionOf(again)).toMatchObject({ player: "bob", card: { type: "minus-2" } })
    expect(problems(again)).toEqual([])
  })
})
