import type { Card, GameEvent } from "@tarot/engine"
import { describe, expect, it } from "vitest"
import { calledBy, takenFrom } from "./moments"

const card = (id: string): Card => (id === "excuse" ? { id, suit: "excuse", rank: 0 } : { id, suit: id.split("-")[0] as Card["suit"], rank: Number(id.split("-")[1]) })
const trick = (plays: [string, string][], winner: string) => {
  const events: GameEvent[] = [...plays.map(([playerId, id]): GameEvent => ({ type: "cardPlayed", playerId, card: card(id) })), { type: "trickWon", playerId: winner }]
  return { lines: events.map((event, v) => ({ v, event })), won: events.at(-1)! }
}

describe("the card that takes the trick from the viewer", () => {
  it("is a cut when a trump falls on the viewer's card of a suit", () => {
    const { lines, won } = trick([["a", "clubs-2"], ["me", "clubs-14"], ["b", "trump-3"], ["c", "clubs-5"]], "b")
    expect(takenFrom(lines, won, "me", 4)).toEqual({ by: "b", card: card("trump-3"), cut: true })
  })
  it("is a higher trump on the viewer's trump", () => {
    const { lines, won } = trick([["a", "trump-2"], ["me", "trump-10"], ["b", "trump-12"], ["c", "trump-1"]], "b")
    expect(takenFrom(lines, won, "me", 4)).toEqual({ by: "b", card: card("trump-12"), cut: false })
  })
  it("is nothing when the viewer never held the trick", () => {
    const { lines, won } = trick([["a", "clubs-14"], ["me", "clubs-2"], ["b", "clubs-3"], ["c", "clubs-5"]], "a")
    expect(takenFrom(lines, won, "me", 4)).toBeNull()
  })
})

describe("the king the taker calls", () => {
  it("is told to the viewer who holds it", () => {
    expect(calledBy({ type: "called", playerId: "a", king: "hearts-14" }, [card("hearts-14")])).toBe("a")
    expect(calledBy({ type: "called", playerId: "a", king: "hearts-14" }, [card("clubs-14")])).toBeNull()
  })
})
