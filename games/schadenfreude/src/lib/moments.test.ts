import type { CardId, GameEvent } from "@schadenfreude/engine"
import { describe, expect, it } from "vitest"
import { cancelledBy } from "./moments"

const trick = (winner: string, plays: [string, CardId][], kept: CardId[], cancelled: CardId[]) => {
  const events: GameEvent[] = [...plays.map(([playerId, card]): GameEvent => ({ type: "play", playerId, card })), { type: "trick", playerId: winner, kept, cancelled, discarded: [] }]
  return { lines: events.map((event, v) => ({ v, event })), end: events.at(-1)! }
}

describe("the card that cancels one of the viewer's", () => {
  it("is told with who played it, when it takes a card out of their pile", () => {
    const { lines, end } = trick("me", [["a", "axe:9"], ["me", "axe:3"], ["b", "helm:7"]], ["axe:3", "helm:7"], ["potion:7", "helm:7"])
    expect(cancelledBy(lines, end, "me")).toEqual({ by: "b", card: "potion:7" })
  })
  it("is told when it takes the card that won the trick", () => {
    const { lines, end } = trick("me", [["a", "axe:9"], ["me", "axe:7"], ["b", "helm:7"]], ["axe:7", "helm:7"], ["axe:7", "helm:7"])
    expect(cancelledBy(lines, end, "me")).toEqual({ by: "b", card: "axe:7" })
  })
  it("is nothing when the viewer's own card did it, or when two cards of others cancel each other", () => {
    const own = trick("me", [["a", "axe:9"], ["me", "axe:7"], ["b", "axe:1"]], ["axe:7"], ["potion:7", "axe:7"])
    expect(cancelledBy(own.lines, own.end, "me")).toBeNull()
    const others = trick("me", [["a", "axe:9"], ["me", "axe:7"], ["b", "helm:2"], ["c", "potion:2"]], ["axe:7", "helm:2", "potion:2"], ["helm:2", "potion:2"])
    expect(cancelledBy(others.lines, others.end, "me")).toBeNull()
  })
  it("is nothing in a trick that somebody else took, the viewer's card in it or not", () => {
    const { lines, end } = trick("a", [["a", "axe:3"], ["me", "helm:7"], ["b", "potion:7"]], ["axe:3", "helm:7", "potion:7"], ["helm:7", "potion:7"])
    expect(cancelledBy(lines, end, "me")).toBeNull()
    expect(cancelledBy(lines, end, null)).toBeNull()
  })
})
