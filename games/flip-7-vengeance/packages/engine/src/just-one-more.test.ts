import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { close, open } from "./machine"
import { startRound } from "./round"
import { type Layout, decisionOf, discardTitles, give, hit, kinds, layout, lineTitles, problems, statusOf, viewOf, waiting } from "./test-utils"

// "Just One More!" (booklet page 10, and the publisher's FAQ): force any player to accept the next card. If an Action card is flipped, that player
// can resolve it. They must stay.

/** ana hits a Just One More, and the cards after it are the deck of the test. */
const holding = (spec: Layout, deck: Layout["deck"] = []) => hit(layout({ ...spec, deck: ["just-one-more", ...(deck ?? [])] }), "ana")

describe("a Just One More", () => {
  it("is played by the player who flipped it on any player who has not busted, themselves and a player who has stayed included (p. 9)", () => {
    const state = holding({ lines: { bob: ["number-5", "number-5"], cleo: ["number-2"] }, status: { bob: "busted", cleo: "stayed" } })
    expect(decisionOf(state)).toMatchObject({ player: "ana", card: { type: "just-one-more" }, targets: ["ana", "cleo"] })
  })

  it("makes the player take the next card, then stay (p. 10); the Just One More is discarded once the card is taken (FAQ)", () => {
    const result = step(holding({ lines: { bob: ["number-3"] } }, ["number-8"]), { type: "target", playerId: "ana", target: "bob" })
    expect(lineTitles(result.state, "bob")).toEqual(["number-3", "number-8"])
    expect(statusOf(result.state, "bob")).toBe("stayed")
    expect(discardTitles(result.state)[0]).toBe("just-one-more")
    expect(kinds(result)).toEqual(["play", "draw", "stay"])
    expect(result.events[1]!.event).toMatchObject({ kind: "draw", by: "bob", how: "more", card: { type: "number-8" } })
    expect(result.events[2]!.event).toEqual({ kind: "stay", by: "bob", points: 11 })
    // bob has no more turns: after ana's hit, the turn goes to cleo, then back to ana
    expect(waiting(result.state)).toBe("cleo")
    expect(problems(result.state)).toEqual([])
  })

  it("can make the player bust: they do not stay, they are out (p. 10)", () => {
    const state = give(holding({ lines: { bob: ["number-8"] } }, ["number-8"]), "ana", "bob")
    expect(statusOf(state, "bob")).toBe("busted")
  })

  it("lets the player take an Action or Modifier card and resolve it, choosing where it goes, then stay (p. 10, open point 11)", () => {
    const state = give(holding({ lines: { bob: ["number-3"] } }, ["minus-4"]), "ana", "bob")
    // bob holds the −4 and the Just One More is on the discard pile already
    expect(decisionOf(state)).toMatchObject({ player: "bob", card: { type: "minus-4" } })
    expect(discardTitles(state)[0]).toBe("just-one-more")
    expect(statusOf(state, "bob")).toBe("active")
    const played = give(state, "bob", "cleo")
    expect(lineTitles(played, "cleo")).toEqual(["minus-4"])
    expect(statusOf(played, "bob")).toBe("stayed")
    expect(problems(played)).toEqual([])
  })

  it("keeps a player who has stayed out of the turns (p. 9)", () => {
    const state = give(holding({ lines: { bob: ["number-3"] }, status: { bob: "stayed" } }, ["number-9"]), "ana", "bob")
    expect(lineTitles(state, "bob")).toEqual(["number-3", "number-9"])
    expect(statusOf(state, "bob")).toBe("stayed")
  })

  it("makes the holder of The Zero stay all the same, which may leave them no way to a Flip 7 (p. 8)", () => {
    const state = give(holding({ lines: { bob: ["zero", "number-4"] } }, ["number-6"]), "ana", "bob")
    expect(statusOf(state, "bob")).toBe("stayed")
    expect(viewOf(state, null).players[1]!.score).toBe(0)
  })

  it("can give the player their seventh Number card: a Flip 7 ends the round at once (open point 9)", () => {
    const state = give(holding({ lines: { bob: ["number-1", "number-2", "number-3", "number-4", "number-5", "number-6"] }, status: { bob: "stayed" } }, ["number-7"]), "ana", "bob")
    expect(state.rounds).toEqual([[0, 28 + 15, 0]])
    expect(state.stats[1]).toEqual({ busts: 0, flip7: 1 })
    expect(problems(state)).toEqual([])
  })

  it("can be played by its holder on themselves: they take the card and stay, which ends their turn", () => {
    const state = give(holding({ lines: { ana: ["number-10"] } }, ["number-2"]), "ana", "ana")
    expect(lineTitles(state, "ana")).toEqual(["number-10", "number-2"])
    expect(statusOf(state, "ana")).toBe("stayed")
    expect(waiting(state)).toBe("bob")
  })

  it("dealt to a player, makes the player it is played on stay before the deal reaches them: they get no card of the deal (open point 2)", () => {
    const ctx = open(layout({ dealer: "cleo", stack: [], deck: ["just-one-more", "number-6", "number-7", "number-8"] }))
    startRound(ctx)
    const dealt = close(ctx).state
    // ana, on the Dealer's left, was dealt the Just One More: she plays it on bob, who takes the 6 and stays, then the deal goes on to cleo
    const played = give(dealt, "ana", "bob")
    expect(lineTitles(played, "bob")).toEqual(["number-6"])
    expect(statusOf(played, "bob")).toBe("stayed")
    expect(lineTitles(played, "cleo")).toEqual(["number-7"])
    expect(lineTitles(played, "ana")).toEqual([])
    expect(waiting(played)).toBe("ana")
    expect(problems(played)).toEqual([])
  })

  it("is the only card a player can take when the only player who has not busted is the holder: they play it on themselves (p. 9)", () => {
    const state = holding({ lines: { bob: ["number-5", "number-5"], cleo: ["number-2", "number-2"] }, status: { bob: "busted", cleo: "busted" } }, ["number-9", "number-1"])
    expect(lineTitles(state, "ana")).toEqual(["number-9"])
    expect(statusOf(state, "ana")).toBe("stayed")
    // nobody is active any more: the round is over
    expect(state.rounds).toEqual([[9, 0, 0]])
  })
})
