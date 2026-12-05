import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { deckTitles, give, hit, kinds, layout, lineTitles, problems, refusal, statusOf, stay, viewOf, waiting } from "./test-utils"

// "Playing a round" (booklet pages 3 and 5): the Dealer offers each player in turn to hit (take a card) or stay (take no more cards this round).
// A player who has stayed or busted is no longer active and has no more turns.

describe("a hit", () => {
  it("turns the top card over in front of the player, and passes the turn to the next player (p. 3)", () => {
    const state = layout({ deck: ["number-4", "number-9"] })
    expect(waiting(state)).toBe("ana")
    const result = step(state, { type: "hit", playerId: "ana" })
    expect(lineTitles(result.state, "ana")).toEqual(["number-4"])
    expect(deckTitles(result.state)[0]).toBe("number-9")
    expect(waiting(result.state)).toBe("bob")
    expect(kinds(result)).toEqual(["draw"])
    expect(result.events[0]!.event).toMatchObject({ kind: "draw", by: "ana", how: "hit", card: { type: "number-4" } })
    expect(problems(result.state)).toEqual([])
  })

  it("busts a player who takes a second card of a number they hold (pp. 1, 3): the line stays in front of them, out of play", () => {
    const state = layout({ lines: { ana: ["number-4", "number-8"] }, deck: ["number-4", "number-9"] })
    const result = step(state, { type: "hit", playerId: "ana" })
    expect(statusOf(result.state, "ana")).toBe("busted")
    expect(lineTitles(result.state, "ana")).toEqual(["number-4", "number-8", "number-4"])
    expect(kinds(result)).toEqual(["draw", "bust"])
    expect(result.state.stats[0]).toEqual({ busts: 1, flip7: 0 })
    expect(viewOf(result.state, null).players[0]).toMatchObject({ status: "busted", score: 0 })
    expect(waiting(result.state)).toBe("bob")
    expect(problems(result.state)).toEqual([])
  })

  it("busts on a 7 that comes after the Unlucky 7, which counts as a 7", () => {
    expect(statusOf(hit(layout({ lines: { ana: ["unlucky-7"] }, deck: ["number-7"] }), "ana"), "ana")).toBe("busted")
  })

  it("does not bust on a second 13 with the Lucky 13 in the line, whichever came first (p. 9, open point 7)", () => {
    expect(statusOf(hit(layout({ lines: { ana: ["lucky-13"] }, deck: ["number-13"] }), "ana"), "ana")).toBe("active")
    expect(statusOf(hit(layout({ lines: { ana: ["number-13"] }, deck: ["lucky-13"] }), "ana"), "ana")).toBe("active")
    expect(statusOf(hit(layout({ lines: { ana: ["lucky-13", "number-13"] }, deck: ["number-13"] }), "ana"), "ana")).toBe("busted")
  })

  it("skips a busted player from then on", () => {
    let state = layout({ lines: { ana: ["number-4"] }, deck: ["number-4", "number-1", "number-2", "number-3"] })
    state = hit(state, "ana")
    state = hit(state, "bob")
    state = hit(state, "cleo")
    // cleo was the last: the turn goes back to the first player still in, bob
    expect(waiting(state)).toBe("bob")
    expect(statusOf(state, "ana")).toBe("busted")
  })

  it("lets the last active player hit again and again, one hit per turn", () => {
    let state = layout({
      status: { ana: "stayed", bob: "stayed" },
      lines: { ana: ["number-1"], bob: ["number-2"] },
      stack: [{ kind: "turn", player: "cleo" }],
      deck: ["number-5", "number-6", "number-7"],
    })
    state = hit(state, "cleo")
    expect(waiting(state)).toBe("cleo")
    state = hit(state, "cleo")
    expect(lineTitles(state, "cleo")).toEqual(["number-5", "number-6"])
    expect(problems(state)).toEqual([])
  })
})

describe("a stay", () => {
  it("takes no more cards this round and passes the turn on (p. 3): the line stays where it is, scored at the end of the round", () => {
    const state = layout({ lines: { ana: ["number-9", "number-3"] } })
    const result = step(state, { type: "stay", playerId: "ana" })
    expect(statusOf(result.state, "ana")).toBe("stayed")
    expect(lineTitles(result.state, "ana")).toEqual(["number-9", "number-3"])
    expect(result.state.rounds).toEqual([])
    expect(kinds(result)).toEqual(["stay"])
    expect(result.events[0]!.event).toEqual({ kind: "stay", by: "ana", points: 12 })
    expect(waiting(result.state)).toBe("bob")
  })

  it("is never undone: a player who has stayed has no more turns (pp. 3, 9)", () => {
    let state = layout({ lines: { ana: ["number-9"], bob: ["number-1"], cleo: ["number-2"] }, deck: ["number-3", "number-4", "number-5"] })
    state = stay(state, "ana")
    state = hit(state, "bob")
    state = hit(state, "cleo")
    expect(waiting(state)).toBe("bob")
  })

  it("is refused with nothing in front of the player: they hit (open point 4)", () => {
    const state = layout({})
    expect(refusal(() => stay(state, "ana"))).toBe("CANNOT_STAY")
    expect(viewOf(state, null).phase).toEqual({ kind: "turn", player: "ana", canStay: false })
  })

  it("is allowed with any card in front of the player, a lone Modifier card included (open point 4)", () => {
    const state = layout({ lines: { ana: ["minus-2"] } })
    expect(statusOf(stay(state, "ana"), "ana")).toBe("stayed")
  })

  it("leaves the line in play: the Modifier card of another player still reaches it (p. 11)", () => {
    let state = layout({ lines: { ana: ["number-9"], bob: ["number-4"] }, deck: ["minus-4"] })
    state = stay(state, "ana")
    state = hit(state, "bob")
    expect(viewOf(state, null).phase).toMatchObject({ kind: "target", player: "bob", targets: ["ana", "bob", "cleo"] })
    state = give(state, "bob", "ana")
    expect(lineTitles(state, "ana")).toEqual(["number-9", "minus-4"])
    expect(statusOf(state, "ana")).toBe("stayed")
  })
})

describe("what is refused", () => {
  const state = deepFreeze(layout({ lines: { ana: ["number-9"] } }))

  it("an action of another player than the one waited for: NOT_YOUR_TURN", () => {
    expect(refusal(() => hit(state, "bob"))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => stay(state, "stranger"))).toBe("NOT_YOUR_TURN")
  })

  it("an action that is not one of this step: INVALID_ACTION", () => {
    expect(refusal(() => give(state, "ana", "bob"))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, { type: "deal", playerId: "ana" }))).toBe("INVALID_ACTION")
  })

  it("anything that is not an action: INVALID_ACTION", () => {
    for (const junk of [null, 7, "hit", {}, { type: "hit" }, { type: "fold", playerId: "ana" }, { type: "toString", playerId: "ana" }, { playerId: "ana" }]) {
      expect(refusal(() => step(state, junk as never)), JSON.stringify(junk)).toBe("INVALID_ACTION")
    }
  })

  it("any action once the game is over: GAME_OVER", () => {
    const over = layout({ stack: [], rounds: [[250, 10, 10]] })
    expect(refusal(() => hit(over, "ana"))).toBe("GAME_OVER")
    expect(refusal(() => step(over, { type: "deal", playerId: "ana" }))).toBe("GAME_OVER")
  })

  it("and a refusal never touches the state it was given (frozen here)", () => {
    expect(() => hit(state, "ana")).not.toThrow()
    expect(lineTitles(state, "ana")).toEqual(["number-9"])
  })
})
