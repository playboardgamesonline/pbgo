import { COUNT_SECONDS, type GameEvent } from "@skull/engine"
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
  const lost: GameEvent = { type: "lost", playerId: "a", by: null, disc: null }
  const skullOf = (owner: string): GameEvent => ({ type: "flipped", playerId: "a", owner, disc: { id: 7, type: "skull" } })

  it("sends the disc its player chose to the middle at once, then the table swallows it before the move is over", () => {
    const { lost: loss, settle } = timelineOf(linesOf(lost))
    expect(loss).toMatchObject({ playerId: "a", chosen: true, leave: 0, last: null })
    expect(loss!.gone).toBeGreaterThan(loss!.sink)
    expect(settle).toBeCloseTo(loss!.gone)
  })

  it("lets the skull of another player be seen, then the discs be taken back, before one leaves", () => {
    const { lost: loss, settle } = timelineOf(linesOf(skullOf("b"), { type: "failed", playerId: "a", owner: "b" }, { ...lost, by: "b" }))
    expect(loss!.chosen).toBe(false)
    expect(loss!.back).toBeGreaterThan(PACE_SETTINGS.flipped)
    expect(loss!.leave).toBeGreaterThan(loss!.back)
    expect(settle).toBeCloseTo(loss!.gone)
    expect(settle).toBeLessThan(COUNT_SECONDS.taken + 0.5)
  })

  it("knows the last disc of a player: their own skull, which was turned over, or one that nobody saw", () => {
    const out: GameEvent = { type: "out", playerId: "a" }
    expect(timelineOf(linesOf(skullOf("a"), lost, out)).lost!.last).toEqual({ id: 7 })
    expect(timelineOf(linesOf(skullOf("b"), { ...lost, by: "b" }, out)).lost!.last).toEqual({ id: null })
  })
})

describe("the break the engine leaves", () => {
  it("lasts as long as the board takes to show how the challenge ended", () => {
    expect(timelineOf(linesOf(flipped, { type: "won", playerId: "a", wins: 1 })).settle).toBeLessThan(COUNT_SECONDS.won + 0.5)
    expect(timelineOf(linesOf({ type: "lost", playerId: "a", by: null, disc: null })).settle).toBeLessThan(COUNT_SECONDS.chosen + 0.5)
  })
})
