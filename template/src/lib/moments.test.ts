import type { Card, GameEvent } from "@template/engine"
import { describe, expect, it } from "vitest"
import { beatenBy } from "./moments"

const card = (value: number): Card => ({ id: `sun-${value}`, color: "sun", value })
/** A trick: who played what, in order, and who took it */
const trick = (plays: [string, number][], winner: string) => {
  const events: GameEvent[] = [...plays.map(([playerId, value]): GameEvent => ({ type: "cardPlayed", playerId, card: card(value) })), { type: "trickWon", playerId: winner, cards: plays.map(([, value]) => card(value)) }]
  return { lines: events.map((event, v) => ({ v, event })), won: events.at(-1)! }
}

describe("the card that takes the trick from the viewer", () => {
  it("is told when the last player lays it over the viewer's, which held the trick", () => {
    const { lines, won } = trick([["a", 3], ["me", 7], ["b", 9]], "b")
    expect(beatenBy(lines, won, "me", false)).toEqual({ by: "b", card: card(9) })
  })
  it("is the lowest one in the variant where the lowest wins", () => {
    const { lines, won } = trick([["a", 8], ["me", 4], ["b", 2]], "b")
    expect(beatenBy(lines, won, "me", true)).toEqual({ by: "b", card: card(2) })
  })
  it("is nothing when the trick was somebody else's, was taken earlier, or is the viewer's", () => {
    const other = trick([["a", 8], ["me", 7], ["b", 9]], "b")
    expect(beatenBy(other.lines, other.won, "me", false)).toBeNull()
    const early = trick([["me", 7], ["a", 9], ["b", 1]], "a")
    expect(beatenBy(early.lines, early.won, "me", false)).toBeNull()
    const mine = trick([["a", 3], ["b", 4], ["me", 9]], "me")
    expect(beatenBy(mine.lines, mine.won, "me", false)).toBeNull()
    expect(beatenBy(mine.lines, mine.won, null, false)).toBeNull()
  })
})
