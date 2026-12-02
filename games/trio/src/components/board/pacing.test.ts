import type { TrioEvent } from "@trio/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { describe, expect, it } from "vitest"
import { dealSeconds, PACE_SETTINGS, timelineOf } from "./pacing"

const P = PACE_SETTINGS
const line = (v: number, event: TrioEvent): LogLine<TrioEvent> => ({ v, event })
const start = line(1, { kind: "start", first: "a" })

describe("the pace of the last move", () => {
  it("deals every card at the start, the last one setting out after all the others", () => {
    const timeline = timelineOf([start], 36)
    expect(timeline.opening).toBe(true)
    expect(timeline.settle).toBeCloseTo(dealSeconds(36) + P.landing, 9)
  })

  it("lands a card revealed, and says where it came from", () => {
    const timeline = timelineOf([start, line(2, { kind: "reveal", by: "a", from: { player: "b", end: "highest" } })], 36)
    expect(timeline.opening).toBe(false)
    expect(timeline.revealed).toEqual({ by: "a", from: { player: "b", end: "highest" } })
    expect(timeline.ending).toBeNull()
    expect(timeline.settle).toBeCloseTo(Math.max(P.reveal, P.landing), 9)
  })

  it("keeps the cards of a turn that failed on show about two seconds after the last one, the same for every player (reading 6)", () => {
    const log = [start, line(2, { kind: "reveal", by: "a", from: { place: 0 } }), line(3, { kind: "reveal", by: "a", from: { place: 4 } }), line(3, { kind: "miss", by: "a" })]
    const timeline = timelineOf(log, 36)
    expect(timeline.ending).toEqual({ kind: "miss" })
    expect(P.missHold).toBeGreaterThanOrEqual(1.8)
    expect(timeline.settle).toBeCloseTo(P.reveal + P.missHold, 9)
  })

  it("keeps a trio on show a moment, with where each of its three cards was revealed from, in the order revealed", () => {
    const log = [
      start,
      line(2, { kind: "reveal", by: "a", from: { place: 1 } }),
      line(3, { kind: "miss", by: "a" }),
      line(4, { kind: "reveal", by: "b", from: { place: 2 } }),
      line(5, { kind: "reveal", by: "b", from: { player: "b", end: "lowest" } }),
      line(6, { kind: "reveal", by: "b", from: { player: "c", end: "highest" } }),
      line(6, { kind: "trio", by: "b", number: 5 }),
    ]
    const timeline = timelineOf(log, 36)
    expect(timeline.ending).toEqual({ kind: "trio", by: "b", number: 5, sources: [{ place: 2 }, { player: "b", end: "lowest" }, { player: "c", end: "highest" }] })
    expect(timeline.settle).toBeCloseTo(P.reveal + P.trioHold, 9)
  })

  it("holds the end of the game after the trio that won it", () => {
    const log = [start, line(2, { kind: "reveal", by: "a", from: { place: 1 } }), line(2, { kind: "trio", by: "a", number: 7 }), line(2, { kind: "end", winner: "a", goal: "sevens" })]
    expect(timelineOf(log, 36).settle).toBeCloseTo(P.reveal + P.trioHold + P.end, 9)
  })

  it("deals nothing and flies nothing for a visitor who asks for less motion", () => {
    expect(timelineOf([start], 36, true)).toMatchObject({ opening: false, settle: 0 })
    const revealed = timelineOf([start, line(2, { kind: "reveal", by: "a", from: { player: "b", end: "highest" } })], 36, true)
    expect(revealed).toMatchObject({ revealed: null, ending: null, settle: 0 })
  })

  it("still keeps on show what is read for a visitor who asks for less motion: a card not seen is not remembered", () => {
    const missed = timelineOf([start, line(2, { kind: "reveal", by: "a", from: { place: 0 } }), line(3, { kind: "reveal", by: "a", from: { place: 4 } }), line(3, { kind: "miss", by: "a" })], 36, true)
    expect(missed).toMatchObject({ revealed: null, ending: { kind: "miss" } })
    expect(missed.settle).toBeCloseTo(P.missHold, 9)
    const trio = timelineOf([start, line(2, { kind: "reveal", by: "a", from: { place: 1 } }), line(2, { kind: "trio", by: "a", number: 7 }), line(2, { kind: "end", winner: "a", goal: "sevens" })], 36, true)
    expect(trio.ending).toMatchObject({ kind: "trio", by: "a", number: 7 })
    expect(trio.settle).toBeCloseTo(P.trioHold, 9)
  })
})
