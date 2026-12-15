import { DECK, type PlayerView } from "@love-letter/engine"
import { describe, expect, it } from "vitest"
import { aidInfoOf } from "./aid-info"

const NAMES = Object.fromEntries(DECK.map(({ type }) => [type, type])) as Parameters<typeof aidInfoOf>[1]
const guard = DECK.find((entry) => entry.type === "guard")!

describe("the aids of Love Letter", () => {
  it("lists the cards played this round, and the characters not seen yet, the viewer's hand counted as seen", () => {
    const view = {
      me: { id: "ana", hand: [{ id: 1, type: "guard" }], playable: [] },
      players: [
        { id: "ana", area: [{ id: 2, type: "guard" }] },
        { id: "bob", area: [{ id: 3, type: "priest" }] },
      ],
      faceUp: [],
    } as unknown as PlayerView
    const info = aidInfoOf(view, NAMES)
    expect(info.discard).toEqual([{ label: "guard", count: 1 }, { label: "priest", count: 1 }])
    expect(info.left?.find((row) => row.label === "guard")).toEqual({ label: "guard", count: guard.copies - 2, of: guard.copies })
  })
})
