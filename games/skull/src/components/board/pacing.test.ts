import type { GameEvent } from "@skull/engine"
import { describe, expect, it } from "vitest"
import { PACE_SETTINGS, timelineOf } from "./pacing"

const linesOf = (...events: GameEvent[]) => events.map((event) => ({ v: 4, event })) as unknown as Parameters<typeof timelineOf>[0]
const flipped: GameEvent = { type: "flipped", playerId: "a", owner: "b", disc: { id: 3, type: "flower" } }

describe("the pace of a challenge won", () => {
  it("shows the last disc, then the discs are taken back, then the mat turns, all before the move is over", () => {
    const { won, settle } = timelineOf(linesOf(flipped, { type: "won", playerId: "a", wins: 1 }))
    expect(won?.playerId).toBe("a")
    expect(won!.take).toBeGreaterThan(PACE_SETTINGS.flipped)
    expect(won!.turn).toBeGreaterThan(won!.take)
    expect(settle).toBeGreaterThan(won!.turn)
  })

  it("turns no mat at the second one, whose mat is turned already", () => {
    expect(timelineOf(linesOf(flipped, { type: "won", playerId: "a", wins: 2 })).won).toBeNull()
  })
})

describe("the pace of a disc lost", () => {
  it("tells the disc its player gives up from the one another takes, and from the last one", () => {
    const lost: GameEvent = { type: "lost", playerId: "a", by: null, disc: null }
    expect(timelineOf(linesOf(lost)).gaveUp).toBe("a")
    expect(timelineOf(linesOf({ ...lost, by: "b" })).gaveUp).toBeNull()
    expect(timelineOf(linesOf(lost, { type: "out", playerId: "a" })).gaveUp).toBeNull()
  })
})
