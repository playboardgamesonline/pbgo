import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { type Layout, cardIn, decisionOf, discardTitles, give, hit, kinds, layout, lineTitles, phaseOf, problems, refusal, statusOf, take, waiting } from "./test-utils"

// "Steal" (booklet page 10, and the publisher's FAQ): steal any face up card on the table and add it to your line. The player who flips it may
// play it on any player who has not busted, themselves included, who then takes the card (open point 12).

/** ana hits a Steal; the lines are the test's. */
const holding = (spec: Layout) => hit(layout({ ...spec, deck: ["steal", ...(spec.deck ?? [])] }), "ana")

describe("a Steal", () => {
  it("is played on a player who has not busted and can take a card from another line, the holder included (p. 9, open point 10)", () => {
    const state = holding({ players: 4, lines: { bob: ["number-4"], cleo: ["number-9", "number-9"] }, status: { cleo: "busted" } })
    // cleo has busted: she cannot steal and her cards cannot be taken; bob has nothing to take from another line; ana and dan can take his 4
    expect(decisionOf(state).targets).toEqual(["ana", "dan"])
  })

  it("lets the player it is played on choose the card they take, from the line of another player who has not busted (p. 10, open point 12)", () => {
    const state = holding({ lines: { ana: ["number-2"], bob: ["number-4", "minus-6"], cleo: ["number-11"] } })
    expect(decisionOf(state).targets).toEqual(["ana", "bob", "cleo"])
    const given = give(state, "ana", "cleo")
    const phase = phaseOf(given, "steal")
    expect(phase).toMatchObject({ player: "cleo", card: { type: "steal" } })
    // the cards of ana and bob, never cleo's own
    expect(phase.cards).toEqual([cardIn(given, "ana", "number-2"), cardIn(given, "bob", "number-4"), cardIn(given, "bob", "minus-6")])
    expect(waiting(given)).toBe("cleo")
    const result = step(given, { type: "steal", playerId: "cleo", card: cardIn(given, "bob", "minus-6") })
    expect(lineTitles(result.state, "cleo")).toEqual(["number-11", "minus-6"])
    expect(lineTitles(result.state, "bob")).toEqual(["number-4"])
    expect(kinds(result)).toEqual(["steal"])
    expect(result.events[0]!.event).toMatchObject({ kind: "steal", by: "cleo", from: "bob", card: { type: "minus-6" } })
    // the Steal goes to the discard pile once its card is taken
    expect(discardTitles(result.state)[0]).toBe("steal")
    expect(problems(result.state)).toEqual([])
  })

  it("is played on oneself and takes its card in one move, for the holder who can use it: the same as playing it on themselves, then taking the card", () => {
    const state = holding({ lines: { ana: ["number-2"], bob: ["number-4", "minus-6"], cleo: ["number-11"] } })
    expect(decisionOf(state).cards).toEqual([cardIn(state, "bob", "number-4"), cardIn(state, "bob", "minus-6"), cardIn(state, "cleo", "number-11")])
    const card = cardIn(state, "bob", "number-4")
    const result = step(state, { type: "steal", playerId: "ana", card })
    expect(kinds(result)).toEqual(["play", "steal"])
    expect(result.state).toEqual(take(give(state, "ana", "ana"), "ana", card))
    expect(lineTitles(result.state, "ana")).toEqual(["number-2", "number-4"])
    // a card she cannot take is refused, and leaves the Steal in her hand
    expect(refusal(() => take(state, "ana", cardIn(state, "ana", "number-2")))).toBe("INVALID_CHOICE")
    expect(refusal(() => take(state, "bob", card))).toBe("NOT_YOUR_TURN")
  })

  it("has no card to take at once for a holder who cannot use it, nor with another card held", () => {
    // no other line holds a card: ana can only give her Steal away
    const alone = holding({ players: 4, lines: { ana: ["number-2"] } })
    expect(decisionOf(alone)).toMatchObject({ targets: ["bob", "cleo", "dan"], cards: [] })
    expect(refusal(() => take(alone, "ana", cardIn(alone, "ana", "number-2")))).toBe("INVALID_ACTION")
    const modifier = hit(layout({ lines: { bob: ["number-4"] }, deck: ["minus-4"] }), "ana")
    expect(decisionOf(modifier).cards).toEqual([])
    expect(refusal(() => take(modifier, "ana", cardIn(modifier, "bob", "number-4")))).toBe("INVALID_ACTION")
  })

  it("refuses a card of the stealer's own line, of a busted line or of nowhere (INVALID_CHOICE), and anybody else (NOT_YOUR_TURN)", () => {
    const given = give(holding({ lines: { ana: ["number-2", "number-3"], bob: ["number-4", "number-4"], cleo: ["number-11", "number-12"] }, status: { bob: "busted" } }), "ana", "cleo")
    expect(refusal(() => take(given, "cleo", cardIn(given, "cleo", "number-11")))).toBe("INVALID_CHOICE")
    expect(refusal(() => take(given, "cleo", cardIn(given, "bob", "number-4")))).toBe("INVALID_CHOICE")
    expect(refusal(() => take(given, "cleo", given.deck[0]!))).toBe("INVALID_CHOICE")
    expect(refusal(() => step(given, { type: "steal", playerId: "cleo", card: "x" } as never))).toBe("INVALID_CHOICE")
    expect(refusal(() => take(given, "ana", cardIn(given, "ana", "number-2")))).toBe("NOT_YOUR_TURN")
  })

  it("busts the player who takes a number they already hold (FAQ)", () => {
    const state = holding({ lines: { ana: ["number-8"], bob: ["number-8"], cleo: ["number-3"] } })
    const given = give(state, "ana", "ana")
    const busted = take(given, "ana", cardIn(given, "bob", "number-8"))
    expect(statusOf(busted, "ana")).toBe("busted")
    expect(lineTitles(busted, "bob")).toEqual([])
  })

  it("can take a player's seventh Number card into a line: a Flip 7, which ends the round at once (open point 9)", () => {
    const state = holding({ lines: { ana: ["number-1", "number-2", "number-3", "number-4", "number-5", "number-6"], bob: ["number-7"], cleo: ["number-9"] } })
    const given = give(state, "ana", "ana")
    const done = take(given, "ana", cardIn(given, "bob", "number-7"))
    expect(done.stats[0]).toEqual({ busts: 0, flip7: 1 })
    expect(done.rounds).toEqual([[28 + 15, 0, 9]])
  })

  it("takes the only card it can reach with nothing to choose, and goes nowhere when there is nothing to take (p. 11)", () => {
    // only bob's 4 is on the table and cleo has busted: ana is the only one who can steal, and there is one card to take
    const one = holding({ lines: { bob: ["number-4"], cleo: ["number-3", "number-3"] }, status: { cleo: "busted" } })
    expect(lineTitles(one, "ana")).toEqual(["number-4"])
    expect(lineTitles(one, "bob")).toEqual([])
    // no card on the table at all, as at the start of a round: the Steal is discarded with no effect
    const none = holding({})
    expect(discardTitles(none)[0]).toBe("steal")
    expect(waiting(none)).toBe("bob")
  })

  it("leaves a player who has stayed out of the turns when they steal", () => {
    const state = holding({ lines: { ana: ["number-1"], bob: ["number-4"], cleo: ["number-10"] }, status: { bob: "stayed" } })
    const given = give(state, "ana", "bob")
    const done = take(given, "bob", cardIn(given, "cleo", "number-10"))
    expect(statusOf(done, "bob")).toBe("stayed")
    expect(waiting(done)).toBe("cleo")
  })
})
