import type { Card, GameEvent } from "@belote/engine"
import { describe, expect, it } from "vitest"
import { takenFrom } from "./moments"

const card = (id: string): Card => ({ id, suit: id.split("-")[0] as Card["suit"], rank: Number(id.split("-")[1]) })
/** The contract, then a trick: who played what, in order, and who took it */
const trick = (trump: Card["suit"], plays: [string, string][], winner: string) => {
  const events: GameEvent[] = [{ type: "contract", playerId: "a", trump }, ...plays.map(([playerId, id]): GameEvent => ({ type: "cardPlayed", playerId, card: card(id) })), { type: "trickWon", playerId: winner, points: 10 }]
  return { lines: events.map((event, v) => ({ v, event })), won: events.at(-1)! }
}

describe("the card that takes the trick from the viewer", () => {
  it("is a cut when a trump falls on the viewer's card of another suit", () => {
    const { lines, won } = trick("hearts", [["a", "clubs-7"], ["me", "clubs-14"], ["b", "hearts-7"], ["c", "clubs-8"]], "b")
    expect(takenFrom(lines, won, "me", 4)).toEqual({ by: "b", card: card("hearts-7"), cut: true })
  })
  it("is a higher card of the suit, from the partner too", () => {
    const { lines, won } = trick("hearts", [["a", "clubs-7"], ["me", "clubs-13"], ["b", "clubs-8"], ["c", "clubs-14"]], "c")
    expect(takenFrom(lines, won, "me", 4)).toEqual({ by: "c", card: card("clubs-14"), cut: false })
  })
  it("is nothing when the viewer never held the trick, or took it", () => {
    const other = trick("hearts", [["a", "clubs-14"], ["me", "clubs-7"], ["b", "clubs-8"], ["c", "clubs-9"]], "a")
    expect(takenFrom(other.lines, other.won, "me", 4)).toBeNull()
    const mine = trick("hearts", [["a", "clubs-7"], ["me", "clubs-14"], ["b", "clubs-8"], ["c", "clubs-9"]], "me")
    expect(takenFrom(mine.lines, mine.won, "me", 4)).toBeNull()
  })
})
