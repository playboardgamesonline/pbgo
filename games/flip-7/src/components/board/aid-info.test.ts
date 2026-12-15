import type { PlayerView } from "@flip-7/engine"
import { describe, expect, it } from "vitest"
import { aidInfoOf, cardLabel } from "./aid-info"

const NAMES = { freeze: "Freeze", "second-chance": "Second Chance" }

/** A table of two where the viewer, ana, has a 5 and a 7 in front of them */
function viewWith(line: string[], deck: { type: string; count: number }[], status: "active" | "stayed" = "active"): PlayerView {
  return {
    me: "ana",
    players: [
      { id: "ana", cards: line.map((type, id) => ({ id, type })), held: [], status, score: 0, total: 0 },
      { id: "bob", cards: [], held: [], status: "active", score: 0, total: 0 },
    ],
    deck: { size: deck.reduce((n, row) => n + row.count, 0), counts: deck },
    discard: [
      { id: 50, type: "number-3" },
      { id: 51, type: "freeze" },
      { id: 52, type: "number-3" },
    ],
  } as unknown as PlayerView
}

describe("the aids of Flip 7", () => {
  it("names a number by its figure, a modifier by its sign and an action by its name", () => {
    expect([cardLabel("number-7", NAMES), cardLabel("plus-4", NAMES), cardLabel("times-2", NAMES), cardLabel("freeze", NAMES)]).toEqual(["7", "+4", "×2", "Freeze"])
  })

  it("counts the discard by card, and lists what the draw pile holds", () => {
    const info = aidInfoOf(viewWith([], [{ type: "number-1", count: 1 }, { type: "number-2", count: 0 }]), NAMES)
    expect(info.discard).toEqual([{ label: "3", count: 2 }, { label: "Freeze", count: 1 }])
    expect(info.left).toEqual([{ label: "1", count: 1 }])
  })

  it("gives the chance that the next card is a number already in the line", () => {
    const deck = [
      { type: "number-5", count: 3 },
      { type: "number-7", count: 1 },
      { type: "number-9", count: 4 },
      { type: "plus-2", count: 2 },
    ]
    expect(aidInfoOf(viewWith(["number-5", "number-7"], deck), NAMES).risk).toBe(0.4)
    expect(aidInfoOf(viewWith(["number-5", "second-chance"], deck), NAMES).risk).toBe(0)
    expect(aidInfoOf(viewWith(["number-5"], deck, "stayed"), NAMES).risk).toBeUndefined()
  })
})
