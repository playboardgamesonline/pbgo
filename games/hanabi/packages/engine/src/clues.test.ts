import { viewLog } from "@pbgo/engine-kit"
import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { clueStep, discardCard, giveClue, handOf, kinds, layout, playCard, problems, refusal, turnOf } from "./test-utils"

/** A table of three where ana gives information to bob, who holds a white 1, a red 1, a red 3, a blue 4 and a white 5, from the left. */
const table = (clues = 8) => layout({ players: 3, turn: "ana", clues, hands: { bob: ["white-1", "red-1", "red-3", "blue-4", "white-5"] } })

describe("giving information (2019 rulebook, p. 3)", () => {
  it("spends a blue token, and points at every card of that colour in the teammate's hand, all at once", () => {
    const s = table()
    const { state, events } = clueStep(s, "ana", "bob", { color: "red" })
    expect(state.clues).toBe(7)
    const bob = handOf(state, "bob")
    expect(events.map(({ event }) => event)).toEqual([{ kind: "clue", by: "ana", to: "bob", color: "red", cards: [bob[1]!.id, bob[2]!.id] }])
    expect(bob.map((card) => card.color)).toEqual([null, "red", "red", null, null])
    expect(turnOf(state)).toBe("bob")
    expect(problems(state)).toEqual([])
  })

  it("points at every card of that value the same way", () => {
    const { state, events } = clueStep(table(), "ana", "bob", { value: 1 })
    const bob = handOf(state, "bob")
    expect(events[0]!.event).toEqual({ kind: "clue", by: "ana", to: "bob", value: 1, cards: [bob[0]!.id, bob[1]!.id] })
    expect(bob.map((card) => card.value)).toEqual([1, 1, null, null, null])
  })

  it("tells the other cards of the hand that they are not of that colour or value, the information being complete (the reading validated for p. 3)", () => {
    let s = giveClue(table(), "ana", "bob", { color: "red" })
    expect(handOf(s, "bob").map((card) => card.notColors)).toEqual([["red"], [], [], ["red"], ["red"]])
    s = giveClue({ ...s, turn: 2 }, "cleo", "bob", { value: 5 })
    expect(handOf(s, "bob").map((card) => [card.value, card.notValues])).toEqual([
      [null, [5]],
      [null, [5]],
      [null, [5]],
      [null, [5]],
      [5, []],
    ])
    // what was told stays: the colours it is not, in the order of the colours, each once
    s = giveClue({ ...s, turn: 0 }, "ana", "bob", { color: "blue" })
    s = giveClue({ ...s, turn: 0 }, "ana", "bob", { color: "white" })
    s = giveClue({ ...s, turn: 0 }, "ana", "bob", { color: "blue" })
    expect(handOf(s, "bob").map((card) => card.notColors)).toEqual([["red", "blue"], ["white", "blue"], ["white", "blue"], ["white", "red"], ["red", "blue"]])
    expect(handOf(s, "bob").map((card) => card.color)).toEqual(["white", "red", "red", "blue", "white"])
    expect(problems(s)).toEqual([])
  })

  it("may point at no card at all, \"you have no white cards\": the token is spent all the same, and the whole hand is told", () => {
    const s = layout({ players: 2, turn: "ana", hands: { bob: ["red-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    const { state, events } = clueStep(s, "ana", "bob", { color: "white" })
    expect(state.clues).toBe(7)
    expect(events[0]!.event).toEqual({ kind: "clue", by: "ana", to: "bob", color: "white", cards: [] })
    expect(handOf(state, "bob").every((card) => card.notColors.join() === "white")).toBe(true)
  })

  it("is refused with no blue token in the lid, with NO_CLUE_TOKEN: the player must discard or play", () => {
    const s = table(0)
    expect(refusal(() => giveClue(s, "ana", "bob", { color: "red" }))).toBe("NO_CLUE_TOKEN")
    // ana holds what a test does not name, the last cards of the box: a green 3 among them
    expect(discardCard(s, "ana", "green-3").clues).toBe(1)
  })

  it("is given to another player of the table only, with INVALID_TARGET", () => {
    const s = table()
    expect(refusal(() => giveClue(s, "ana", "ana", { color: "red" }))).toBe("INVALID_TARGET")
    expect(refusal(() => giveClue(s, "ana", "zoe", { color: "red" }))).toBe("INVALID_TARGET")
    expect(refusal(() => step(s, { type: "clue", playerId: "ana", target: 2, color: "red" } as never))).toBe("INVALID_ACTION")
  })

  it("tells one colour or one value, never both and never none, with INVALID_ACTION, and one of the game's, with INVALID_CHOICE", () => {
    const s = table()
    expect(refusal(() => step(s, { type: "clue", playerId: "ana", target: "bob", color: "red", value: 3 } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(s, { type: "clue", playerId: "ana", target: "bob" } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(s, { type: "clue", playerId: "ana", target: "bob", color: "multi" } as never))).toBe("INVALID_CHOICE")
    expect(refusal(() => step(s, { type: "clue", playerId: "ana", target: "bob", color: "black" } as never))).toBe("INVALID_CHOICE")
    expect(refusal(() => step(s, { type: "clue", playerId: "ana", target: "bob", value: 6 } as never))).toBe("INVALID_CHOICE")
    expect(refusal(() => step(s, { type: "clue", playerId: "ana", target: "bob", value: "3" } as never))).toBe("INVALID_CHOICE")
    expect(refusal(() => step(s, { type: "clue", playerId: "ana", target: "bob", color: null } as never))).toBe("INVALID_CHOICE")
  })

  it("is an action of a turn: refused from a player whose turn it is not", () => {
    expect(refusal(() => giveClue(table(), "cleo", "bob", { color: "red" }))).toBe("NOT_YOUR_TURN")
  })

  it("draws no card, and ends the turn", () => {
    const s = table()
    const after = clueStep(s, "ana", "bob", { value: 3 })
    expect(kinds(after)).toEqual(["clue"])
    expect(after.state.deck).toEqual(s.deck)
    expect(turnOf(after.state)).toBe("bob")
  })

  it("is public: every player and a spectator read it in full", () => {
    const { events } = clueStep(table(), "ana", "bob", { color: "red" })
    for (const viewer of ["ana", "bob", "cleo", null]) expect(viewLog(events, viewer)).toEqual([events[0]!.event])
  })

  it("keeps the notes of a card while it is in the hand, and lets them leave with it", () => {
    let s = giveClue(table(7), "ana", "bob", { color: "red" })
    expect(handOf(s, "bob")[1]!.color).toBe("red")
    s = playCard(s, "bob", "red-1")
    // the red 1 is on its firework; the new card at the left end is told nothing; the red 3 keeps its note
    const bob = handOf(s, "bob")
    expect(bob[0]!).toMatchObject({ color: null, value: null, notColors: [], notValues: [] })
    expect(bob.map((card) => card.color)).toEqual([null, null, "red", null, null])
  })

  it("never writes to the state it is given", () => {
    const s = deepFreeze(table())
    const before = JSON.stringify(s)
    giveClue(s, "ana", "bob", { color: "red" })
    giveClue(s, "ana", "bob", { value: 4 })
    expect(JSON.stringify(s)).toBe(before)
  })
})
