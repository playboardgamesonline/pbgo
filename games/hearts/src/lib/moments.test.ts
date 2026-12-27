import type { Card, GameEvent } from "@hearts/engine"
import { describe, expect, it } from "vitest"
import { passedBy, queenGivenBy } from "./moments"

const card = (id: string): Card => ({ id, suit: id.split("-")[0] as Card["suit"], rank: Number(id.split("-")[1]) })
const trick = (plays: [string, string][], winner: string) => {
  const events: GameEvent[] = [...plays.map(([playerId, id]): GameEvent => ({ type: "cardPlayed", playerId, card: card(id) })), { type: "trickWon", playerId: winner, cards: plays.map(([, id]) => card(id)), points: 13 }]
  return { lines: events.map((event, v) => ({ v, event })), won: events.at(-1)! }
}

describe("the queen of spades handed to the viewer", () => {
  it("is told with who laid it, when the viewer takes the trick", () => {
    const { lines, won } = trick([["me", "spades-13"], ["a", "spades-12"], ["b", "spades-3"]], "me")
    expect(queenGivenBy(lines, won, "me")).toBe("a")
  })
  it("is nothing when the viewer laid it, or the trick is somebody else's", () => {
    expect(queenGivenBy(trick([["a", "spades-2"], ["me", "spades-12"]], "me").lines, trick([["a", "spades-2"], ["me", "spades-12"]], "me").won, "me")).toBeNull()
    const other = trick([["me", "spades-2"], ["a", "spades-12"], ["b", "spades-13"]], "b")
    expect(queenGivenBy(other.lines, other.won, "me")).toBeNull()
  })
})

describe("who passed the viewer their cards", () => {
  const seats = ["a", "me", "b", "c"]
  it("is the player before them to the left, after them to the right, across at four", () => {
    expect(passedBy({ type: "cardsPassed", direction: "left" }, "me", seats)).toBe("a")
    expect(passedBy({ type: "cardsPassed", direction: "right" }, "me", seats)).toBe("b")
    expect(passedBy({ type: "cardsPassed", direction: "across" }, "me", seats)).toBe("c")
  })
  it("is nobody on a round where the cards stay, or for a visitor", () => {
    expect(passedBy({ type: "cardsPassed", direction: "hold" }, "me", seats)).toBeNull()
    expect(passedBy({ type: "cardsPassed", direction: "left" }, null, seats)).toBeNull()
  })
})
