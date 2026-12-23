import type { CardFace, PlayerView, PublicSeat } from "@flip-7-vengeance/engine"
import { describe, expect, it } from "vitest"
import { MISSING_CATALOG } from "../../lib/catalog"
import { promptOf, turnOf } from "./prompt"

const words = {
  ...MISSING_CATALOG.words,
  targetCard: "Choose the player who gets {card}",
  promptMustHit: "With {card} in front of you, you can’t stay",
  promptSteal: "Choose the card you steal",
  promptSwap: "Choose two cards of two players to swap",
  promptSwapSecond: "Choose the card to swap with {card}",
  promptDiscard: "Choose the card to discard",
}
const names = { ...MISSING_CATALOG.names, zero: "The Zero", steal: "Steal", swap: "Swap", discard: "Discard", "flip-four": "Flip Four" }
const face = (type: string, id: number): CardFace => ({ id, type })
const seat = (id: string, cards: CardFace[] = []): PublicSeat => ({ id, cards, held: [], status: "active", score: 0, total: 0 })

/** A view of a table of three, seen by `a`, in the phase given */
const viewOf = (phase: PlayerView["phase"], lines: Record<string, CardFace[]> = {}, me: string | null = "a"): PlayerView => ({
  options: { targetScore: 200 },
  me,
  players: ["a", "b", "c"].map((id) => seat(id, lines[id] ?? [])),
  standings: [],
  dealer: "c",
  deck: { size: 80, counts: [] },
  discard: [],
  round: 1,
  rounds: [],
  target: 200,
  phase,
  results: null,
})
const say = (view: PlayerView, swapFirst: number | null = null) => promptOf(view, { words, names }, swapFirst)

describe("what the viewer is told to do", () => {
  it("is where the card they hold goes, by the name of the card", () => {
    expect(say(viewOf({ kind: "target", player: "a", card: face("flip-four", 9), targets: ["a", "b"], cards: [] }))).toBe("Choose the player who gets Flip Four")
    expect(say(viewOf({ kind: "target", player: "a", card: face("minus-6", 9), targets: ["b", "c"], cards: [] }))).toBe("Choose the player who gets −6")
  })

  it("is the card a Steal takes, the card a Discard sends away, and the two cards of a Swap, the second once the first is picked", () => {
    expect(say(viewOf({ kind: "steal", player: "a", card: face("steal", 9), cards: [1, 2] }))).toBe("Choose the card you steal")
    expect(say(viewOf({ kind: "target", player: "a", card: face("steal", 9), targets: ["a", "b"], cards: [1, 2] }))).toBe("Choose the card you steal")
    expect(say(viewOf({ kind: "discard", player: "a", card: face("discard", 9), cards: [1, 2] }))).toBe("Choose the card to discard")
    const swap = viewOf({ kind: "swap", player: "a", card: face("swap", 9), cards: [1, 2] }, { b: [face("number-5", 1)], c: [face("lucky-13", 2)] })
    expect(say(swap)).toBe("Choose two cards of two players to swap")
    expect(say(swap, 1)).toBe("Choose the card to swap with 5")
  })

  it("says on their turn why Stay is dim when it is The Zero, and nothing when the line is empty: the draw pile says it", () => {
    expect(say(viewOf({ kind: "turn", player: "a", canStay: false }, { a: [face("zero", 3)] }))).toBe("With The Zero in front of you, you can’t stay")
    expect(say(viewOf({ kind: "turn", player: "a", canStay: false }))).toBeNull()
    expect(say(viewOf({ kind: "turn", player: "a", canStay: true }, { a: [face("number-4", 3)] }))).toBeNull()
  })

  it("is nothing while another player is waited for, between two rounds, once the game is over and for a spectator", () => {
    expect(say(viewOf({ kind: "target", player: "b", card: face("steal", 9), targets: ["a", "c"], cards: [1] }))).toBeNull()
    expect(say(viewOf({ kind: "between", dealer: "a", clock: true }))).toBeNull()
    expect(say(viewOf({ kind: "over" }))).toBeNull()
    expect(say(viewOf({ kind: "steal", player: "a", card: face("steal", 9), cards: [1] }, {}, null))).toBeNull()
  })
})

describe("the player the ticker names", () => {
  it("is the player of the turn or the one who holds a card, and nobody between two rounds or once the game is over", () => {
    expect(turnOf({ kind: "turn", player: "b", canStay: true })).toBe("b")
    expect(turnOf({ kind: "swap", player: "c", card: face("swap", 1), cards: [] })).toBe("c")
    expect(turnOf({ kind: "between", dealer: "a", clock: true })).toBeNull()
    expect(turnOf({ kind: "over" })).toBeNull()
  })
})
