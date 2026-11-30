import type { Face, OdinEvent } from "@odin/engine"
import { describe, expect, it } from "vitest"
import { PACE_SETTINGS, timelineOf } from "./pacing"

// When each thing of the last move happens, from the lines of the log: the cards that come into the middle, the set they beat leaving it (its card taken back to the hand of the player who took it, the rest to the discard), the set left in the middle going
// back to be dealt again with a new hand. Only the last move is paced; the lines before it say what the set in the middle was.

const face = (id: number, type: string): Face => ({ id, type: type as Face["type"] })
const r8 = face(1, "card-red-8")
const r2 = face(2, "card-red-2")
const b9 = face(3, "card-blue-9")
const b3 = face(4, "card-blue-3")
const g5 = face(5, "card-green-5")

const line = (v: number, event: OdinEvent) => ({ v, event })

describe("the pace of the last move", () => {
  it("brings the cards of a round started into the middle from the hand of the player who led", () => {
    const timeline = timelineOf([line(1, { kind: "deal", number: 1, starter: "ana", aside: 18 }), line(2, { kind: "lead", by: "ana", cards: [g5], value: 5 })])
    expect(timeline.v).toBe(2)
    expect([...timeline.entrances.entries()]).toEqual([[g5.id, { by: "ana", delay: 0 }]])
    expect(timeline.departures).toEqual([])
    expect(timeline.dealt).toBe(false)
    expect(timeline.settle).toBeCloseTo(Math.max(PACE_SETTINGS.lead, PACE_SETTINGS.landing), 9)
  })

  it("sends the set beaten out of the middle once the cards of a play set out: the card taken back to the player who played, the rest to the discard (p. 1)", () => {
    const timeline = timelineOf([line(1, { kind: "lead", by: "ana", cards: [r8, r2], value: 82 }), line(2, { kind: "play", by: "ben", cards: [b9, b3], value: 93, over: 82, picked: "card-red-2" })])
    expect([...timeline.entrances.keys()]).toEqual([b9.id, b3.id])
    expect(timeline.departures.map(({ face: card, to }) => [card.id, to])).toEqual([
      [r8.id, "discard"],
      [r2.id, "ben"],
    ])
    expect(timeline.departures.every((departure) => departure.delay === PACE_SETTINGS.leave)).toBe(true)
  })

  it("sends the whole set beaten to the discard when the play empties the hand: nothing is taken back", () => {
    const timeline = timelineOf([line(1, { kind: "lead", by: "ana", cards: [r8], value: 8 }), line(2, { kind: "play", by: "ben", cards: [b9], value: 9, over: 8, picked: null })])
    expect(timeline.departures.map(({ to }) => to)).toEqual(["discard"])
  })

  it("sends the set in the middle to the discard when every player but one has passed in a row", () => {
    const timeline = timelineOf([line(1, { kind: "lead", by: "ana", cards: [r8, r2], value: 82 }), line(2, { kind: "pass", by: "ben" }), line(3, { kind: "pass", by: "cleo" }), line(3, { kind: "cleared", next: "ana" })])
    expect(timeline.departures.map(({ face: card, to }) => [card.id, to])).toEqual([
      [r8.id, "discard"],
      [r2.id, "discard"],
    ])
  })

  it("deals a new hand: the set left in the middle goes back to be dealt again, and the hands come in", () => {
    const timeline = timelineOf([line(1, { kind: "lead", by: "ana", cards: [g5], value: 5 }), line(2, { kind: "end", by: "ana", scores: [0, 4] }), line(3, { kind: "deal", number: 2, starter: "ben", aside: 18 })])
    expect(timeline.dealt).toBe(true)
    expect(timeline.departures.map(({ face: card, to }) => [card.id, to])).toEqual([[g5.id, "deal"]])
  })

  it("plays nothing for a visitor who asks for less motion: the move is over as it comes", () => {
    const timeline = timelineOf([line(1, { kind: "lead", by: "ana", cards: [r8, r2], value: 82 }), line(2, { kind: "play", by: "ben", cards: [b9, b3], value: 93, over: 82, picked: "card-red-2" })], true)
    expect(timeline.settle).toBe(0)
    expect(timeline.entrances.size).toBe(0)
    expect(timeline.departures).toEqual([])
  })

  it("has nothing to play for an empty log", () => {
    expect(timelineOf([])).toMatchObject({ v: 0, settle: 0, dealt: false })
  })
})
