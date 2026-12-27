import type { Card, Meld } from "@rami/engine"
import { describe, expect, it } from "vitest"
import { laidOnMine } from "./moments"

const card = (id: string): Card => ({ id, face: id, suit: "hearts", rank: 5 })
const melds: Meld[] = [
  { kind: "run", cards: [], ownerId: "me" },
  { kind: "set", cards: [], ownerId: "a" },
]

describe("a card laid on the viewer's meld", () => {
  it("is told with who laid it, and whether it took the viewer's joker", () => {
    expect(laidOnMine({ type: "laidOff", playerId: "a", meld: 0, card: card("hearts-5"), joker: null }, "me", melds)).toEqual({ by: "a", card: card("hearts-5"), joker: false })
    expect(laidOnMine({ type: "laidOff", playerId: "a", meld: 0, card: card("hearts-5"), joker: card("joker-red") }, "me", melds)?.joker).toBe(true)
  })
  it("is nothing on another player's meld, or when the viewer lays it", () => {
    expect(laidOnMine({ type: "laidOff", playerId: "b", meld: 1, card: card("hearts-5"), joker: null }, "me", melds)).toBeNull()
    expect(laidOnMine({ type: "laidOff", playerId: "me", meld: 0, card: card("hearts-5"), joker: null }, "me", melds)).toBeNull()
  })
})
