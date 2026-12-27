import type { CardId, GameEvent } from "@schadenfreude/engine"
import { describe, expect, it } from "vitest"
import { cancelledBy } from "./moments"

const trick = (plays: [string, CardId][], cancelled: CardId[]) => {
  const events: GameEvent[] = [...plays.map(([playerId, card]): GameEvent => ({ type: "play", playerId, card })), { type: "trick", playerId: "a", kept: [], cancelled, discarded: [] }]
  return { lines: events.map((event, v) => ({ v, event })), end: events.at(-1)! }
}

describe("the card that cancels the viewer's", () => {
  it("is told with who played it, after the viewer", () => {
    const { lines, end } = trick([["a", "axe:3"], ["me", "axe:7"], ["b", "helm:7"]], ["axe:7", "helm:7"])
    expect(cancelledBy(lines, end, "me")).toEqual({ by: "b", card: "helm:7" })
  })
  it("is nothing when the viewer did it, or when it is about others", () => {
    const mine = trick([["b", "helm:7"], ["me", "axe:7"], ["a", "axe:3"]], ["helm:7", "axe:7"])
    expect(cancelledBy(mine.lines, mine.end, "me")).toBeNull()
    const others = trick([["b", "helm:7"], ["a", "axe:7"], ["me", "axe:3"]], ["helm:7", "axe:7"])
    expect(cancelledBy(others.lines, others.end, "me")).toBeNull()
    expect(cancelledBy(others.lines, others.end, null)).toBeNull()
  })
})
