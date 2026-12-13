import type { CrewEvent, Face } from "@the-crew-the-quest-for-planet-nine/engine"
import { describe, expect, it } from "vitest"
import { PACE_SETTINGS, timelineOf } from "./pacing"

// When each thing of the last move happens, from the lines of the log: the cards that come into the trick, a trick won held whole in the middle, the trick that lay won gathered to its winner before the next is led, a card communicated, JARVIS's cards turned
// up, an attempt dealt. Only the last move is paced; the lines before it say what lay on the table.

const face = (id: number, type: string): Face => ({ id, type: type as Face["type"] })
const p7 = face(1, "pink-7")
const p9 = face(2, "pink-9")
const b3 = face(3, "blue-3")
const r1 = face(4, "rocket-1")

const line = (v: number, event: CrewEvent) => ({ v, event })
const attempt = (v: number, number = 1) => line(v, { kind: "attempt", number, commander: 0, extra: null, tasks: [] })
const P = PACE_SETTINGS

describe("the pace of the last move", () => {
  it("brings a card played into the trick from the hand of the member who played it", () => {
    const timeline = timelineOf([attempt(1), line(2, { kind: "play", member: 1, card: p7 })])
    expect(timeline.v).toBe(2)
    expect([...timeline.entrances.entries()]).toEqual([[p7.id, { member: 1, delay: 0, from: "hand" }]])
    expect(timeline.gathers).toEqual([])
    expect(timeline.dealt).toBe(false)
    expect(timeline.settle).toBeCloseTo(Math.max(P.play, P.landing), 9)
  })

  it("holds a trick won whole in the middle, and leaves it there: its winner leads the next one", () => {
    const timeline = timelineOf([attempt(1), line(2, { kind: "play", member: 1, card: p7 }), line(3, { kind: "play", member: 0, card: p9 }), line(3, { kind: "trick", number: 1, winner: 0, card: p9 })])
    expect(timeline.gathers).toEqual([])
    expect(timeline.settle).toBeCloseTo(P.play + P.trick, 9)
  })

  it("gathers the trick that lay won in the middle to its winner when the next card is played, a moment later, then brings that card", () => {
    const timeline = timelineOf([
      attempt(1),
      line(2, { kind: "play", member: 1, card: p7 }),
      line(3, { kind: "play", member: 0, card: p9 }),
      line(3, { kind: "trick", number: 1, winner: 0, card: p9 }),
      line(4, { kind: "play", member: 0, card: b3 }),
    ])
    expect(timeline.gathers).toEqual([
      {
        plays: [
          { member: 1, card: p7 },
          { member: 0, card: p9 },
        ],
        winner: 0,
        at: P.linger,
      },
    ])
    expect(timeline.entrances.get(b3.id)).toEqual({ member: 0, delay: P.linger + P.gather, from: "hand" })
  })

  it("brings a card communicated out of the hand, and plays it later from where it lies on the table", () => {
    const communicated = timelineOf([attempt(1), line(2, { kind: "communicate", member: 2, card: b3, place: "top" })])
    expect(communicated.entrances.get(b3.id)).toEqual({ member: 2, delay: 0, from: "hand" })
    const played = timelineOf([attempt(1), line(2, { kind: "communicate", member: 2, card: b3, place: "top" }), line(3, { kind: "play", member: 2, card: b3 })])
    expect(played.entrances.get(b3.id)).toEqual({ member: 2, delay: 0, from: "table" })
  })

  it("turns JARVIS's face-down cards up once the trick that uncovered them is won", () => {
    const timeline = timelineOf([attempt(1), line(2, { kind: "play", member: 2, card: p7 }), line(2, { kind: "trick", number: 1, winner: 2, card: p7 }), line(2, { kind: "turned", cards: [r1] })])
    expect(timeline.turned.get(r1.id)).toBeCloseTo(P.play + P.trick, 9)
  })

  it("deals an attempt: the last trick of the attempt before goes back, and nothing of it is gathered", () => {
    const timeline = timelineOf([
      attempt(1),
      line(2, { kind: "play", member: 1, card: p7 }),
      line(3, { kind: "play", member: 0, card: p9 }),
      line(3, { kind: "trick", number: 1, winner: 0, card: p9 }),
      line(3, { kind: "lost", reason: "task", trick: 1 }),
      attempt(4, 2),
    ])
    expect(timeline.dealt).toBe(true)
    expect(timeline.cleared).toEqual([
      { member: 1, card: p7 },
      { member: 0, card: p9 },
    ])
    expect(timeline.gathers).toEqual([])
    expect(timeline.settle).toBeCloseTo(Math.max(P.attempt, P.landing), 9)
  })

  it("plays nothing for a visitor who asks for less motion", () => {
    const timeline = timelineOf([attempt(1), line(2, { kind: "play", member: 1, card: p7 })], true)
    expect(timeline.settle).toBe(0)
    expect(timeline.entrances.size).toBe(0)
  })
})
