import { viewLog } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { discardCard, discardStep, handNames, heightsOf, kinds, layout, names, playCard, playStep, problems, refusal, turnOf } from "./test-utils"

describe("discarding a card (2019 rulebook, p. 4)", () => {
  it("puts the card face up on the discard pile, brings a blue token back into the lid, and draws the top card of the draw pile", () => {
    const s = layout({ players: 2, turn: "ana", clues: 5, hands: { ana: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] }, deck: ["red-4", "white-2"] })
    const after = discardCard(s, "ana", "blue-3")
    expect(names(after, after.discard)).toEqual(["blue-3"])
    expect(after.clues).toBe(6)
    expect(handNames(after, "ana")).toEqual(["red-4", "white-1", "red-2", "yellow-4", "green-5"])
    expect(names(after, after.deck.slice(0, 1))).toEqual(["white-2"])
    expect(turnOf(after)).toBe("bob")
    expect(problems(after)).toEqual([])
  })

  it("is refused while the 8 blue tokens are in the lid, with CLUE_TOKENS_FULL", () => {
    const s = layout({ players: 2, turn: "ana", clues: 8, hands: { ana: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    expect(refusal(() => discardCard(s, "ana", "white-1"))).toBe("CLUE_TOKENS_FULL")
    expect(discardCard({ ...s, clues: 7 }, "ana", "white-1").clues).toBe(8)
  })

  it("keeps the discarded cards in the order they came, so that anyone may look through them", () => {
    let s = layout({ players: 2, turn: "ana", clues: 3, hands: { ana: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"], bob: ["white-2", "red-3", "blue-4", "yellow-5", "green-1"] } })
    s = discardCard(s, "ana", "red-2")
    s = discardCard(s, "bob", "yellow-5")
    s = discardCard(s, "ana", "green-5")
    expect(names(s, s.discard)).toEqual(["red-2", "yellow-5", "green-5"])
  })

  it("says what happened: the discard, then the draw", () => {
    const s = layout({ players: 3, turn: "ana", clues: 2, hands: { ana: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    expect(kinds(discardStep(s, "ana", "white-1"))).toEqual(["discard", "draw"])
  })
})

describe("playing a card (pp. 4–5)", () => {
  it("starts the firework of its colour with a 1", () => {
    const s = layout({ players: 2, turn: "ana", hands: { ana: ["red-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    const after = playCard(s, "ana", "red-1")
    expect(heightsOf(after)).toEqual({ white: 0, red: 1, blue: 0, yellow: 0, green: 0 })
    expect(names(after, after.fireworks[1]!)).toEqual(["red-1"])
    expect(after.mistakes).toBe(0)
    expect(after.discard).toEqual([])
  })

  it("continues a firework with the value after its highest card", () => {
    const s = layout({ players: 2, turn: "ana", fireworks: { blue: 2 }, hands: { ana: ["blue-3", "red-2", "blue-4", "yellow-4", "green-5"] } })
    const after = playCard(s, "ana", "blue-3")
    expect(names(after, after.fireworks[2]!)).toEqual(["blue-1", "blue-2", "blue-3"])
  })

  it("is a mistake when the card fits no firework: a 2 of a colour with none, a value the firework holds, a value that skips one", () => {
    const cases = [
      { fireworks: {}, card: "white-2" },
      { fireworks: { white: 2 }, card: "white-2" },
      { fireworks: { white: 1 }, card: "white-3" },
      { fireworks: { green: 4 }, card: "green-4" },
    ] as const
    for (const { fireworks, card } of cases) {
      const s = layout({ players: 3, turn: "ana", fireworks, hands: { ana: [card, "red-1", "red-1", "red-1", "blue-1"] } })
      const after = playStep(s, "ana", card)
      expect(names(after.state, after.state.discard), card).toEqual([card])
      expect(after.state.mistakes, card).toBe(1)
      expect(heightsOf(after.state), card).toEqual(heightsOf(s))
      expect(kinds(after), card).toEqual(["mistake", "draw"])
      expect(after.events[0]!.event).toMatchObject({ kind: "mistake", by: "ana", mistakes: 1 })
    }
  })

  it("completes a firework with its 5, which brings a blue token back into the lid for free", () => {
    const s = layout({ players: 2, turn: "ana", clues: 4, fireworks: { yellow: 4 }, hands: { ana: ["yellow-5", "red-2", "blue-3", "white-4", "green-5"] } })
    const after = playStep(s, "ana", "yellow-5")
    expect(heightsOf(after.state).yellow).toBe(5)
    expect(after.state.clues).toBe(5)
    expect(kinds(after)).toEqual(["play", "complete", "draw"])
    expect(after.events[1]!.event).toEqual({ kind: "complete", color: "yellow", bonus: true })
  })

  it("loses the bonus of a complete firework when the 8 blue tokens are in the lid", () => {
    const s = layout({ players: 2, turn: "ana", clues: 8, fireworks: { yellow: 4 }, hands: { ana: ["yellow-5", "red-2", "blue-3", "white-4", "green-5"] } })
    const after = playStep(s, "ana", "yellow-5")
    expect(after.state.clues).toBe(8)
    expect(after.events[1]!.event).toEqual({ kind: "complete", color: "yellow", bonus: false })
  })

  it("draws the top card after a play, at the left end of the hand", () => {
    const s = layout({ players: 2, turn: "ana", hands: { ana: ["red-2", "red-1", "blue-3", "white-4", "green-5"] }, deck: ["white-1"] })
    const after = playCard(s, "ana", "red-1")
    expect(handNames(after, "ana")).toEqual(["white-1", "red-2", "blue-3", "white-4", "green-5"])
  })

  it("can be played whatever the tokens in the lid", () => {
    for (const clues of [0, 8]) {
      const s = layout({ players: 2, turn: "ana", clues, hands: { ana: ["red-1", "red-2", "blue-3", "white-4", "green-5"] } })
      expect(heightsOf(playCard(s, "ana", "red-1")).red).toBe(1)
    }
  })
})

describe("the draw (pp. 2, 4)", () => {
  it("is read in full by the other players, and without its face by the drawer and a spectator", () => {
    const s = layout({ players: 3, turn: "ana", clues: 6, hands: { ana: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] }, deck: ["red-4"] })
    const { state, events } = discardStep(s, "ana", "yellow-4")
    const card = state.hands[0]![0]!.id
    expect(viewLog(events, "bob")).toContainEqual({ kind: "draw", by: "ana", card, face: "red-4" })
    expect(viewLog(events, "cleo")).toContainEqual({ kind: "draw", by: "ana", card, face: "red-4" })
    expect(viewLog(events, "ana")).toContainEqual({ kind: "draw", by: "ana", card })
    expect(viewLog(events, null)).toContainEqual({ kind: "draw", by: "ana", card })
    expect(JSON.stringify(viewLog(events, "ana"))).not.toContain("red-4")
    expect(JSON.stringify(viewLog(events, null))).not.toContain("red-4")
  })

  it("draws nothing when the draw pile is empty", () => {
    const s = layout({ players: 2, turn: "ana", clues: 3, rest: "away", turnsLeft: 2, hands: { ana: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    const after = discardStep(s, "ana", "white-1")
    expect(after.state.hands[0]).toHaveLength(4)
    expect(kinds(after)).toEqual(["discard"])
  })
})
