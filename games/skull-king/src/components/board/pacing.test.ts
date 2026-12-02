import type { Face, SkullKingEvent } from "@skull-king/engine"
import { describe, expect, it } from "vitest"
import { PACE_SETTINGS, timelineOf } from "./pacing"

// When each thing of the last move happens, from the lines of the log: the cards that come into the trick, a trick won held whole in the middle, the trick that lay won gathered to its winner before the next is led, the bid cards that come to the seats, a
// round dealt. Only the last move is paced; the lines before it say what lay in the middle.

const face = (id: number, type: string): Face => ({ id, type: type as Face["type"] })
const p7 = face(1, "parrot-7")
const p9 = face(2, "parrot-9")
const m3 = face(3, "map-3")
const king = face(4, "skull-king")
const j2 = face(5, "jolly-roger-2")

const line = (v: number, event: SkullKingEvent) => ({ v, event })
const round = (v: number) => line(v, { kind: "round", number: 2, dealer: "ana", leader: "ben", cards: 2 })
const P = PACE_SETTINGS

describe("the pace of the last move", () => {
  it("brings a card played into the trick from the hand of the player who played it", () => {
    const timeline = timelineOf([round(1), line(2, { kind: "play", by: "ben", card: p7 })])
    expect(timeline.v).toBe(2)
    expect([...timeline.entrances.entries()]).toEqual([[p7.id, { by: "ben", delay: 0 }]])
    expect(timeline.gathers).toEqual([])
    expect(timeline.settle).toBeCloseTo(Math.max(P.play, P.landing), 9)
  })

  it("brings Graybeard's ghost's card after the card it follows, in the same move (p. 15)", () => {
    const timeline = timelineOf([round(1), line(2, { kind: "play", by: "ben", card: p7 }), line(2, { kind: "play", by: null, card: m3 })])
    expect([...timeline.entrances.entries()]).toEqual([
      [p7.id, { by: "ben", delay: 0 }],
      [m3.id, { by: null, delay: P.play }],
    ])
  })

  it("holds a trick won whole in the middle, and leaves it there when the winner is a player, who leads the next one (reading 11)", () => {
    const lines = [round(1), line(2, { kind: "play", by: "ben", card: p7 }), line(3, { kind: "play", by: "ana", card: p9 }), line(3, { kind: "trick", winner: "ana", card: p9 })]
    const timeline = timelineOf(lines)
    expect(timeline.gathers).toEqual([])
    expect(timeline.lastWinner).toBe(p9.id)
    expect(timeline.settle).toBeCloseTo(P.play + P.trick, 9)
  })

  it("gathers the trick that lay won in the middle to its winner when the next card is played, a moment later, then brings that card", () => {
    const lines = [
      round(1),
      line(2, { kind: "play", by: "ben", card: p7 }),
      line(3, { kind: "play", by: "ana", card: p9 }),
      line(3, { kind: "trick", winner: "ana", card: p9 }),
      line(4, { kind: "play", by: "ana", card: king }),
    ]
    const timeline = timelineOf(lines)
    expect(timeline.gathers).toEqual([
      {
        plays: [
          { by: "ben", card: p7 },
          { by: "ana", card: p9 },
        ],
        winner: "ana",
        at: P.linger,
      },
    ])
    expect(timeline.entrances.get(king.id)).toEqual({ by: "ana", delay: P.linger + P.gather })
    expect(timeline.lastWinner).toBeNull()
  })

  it("gathers a trick won by Graybeard's ghost, who leads at once, after it was held whole, and only then brings his card (p. 15)", () => {
    const lines = [
      round(1),
      line(2, { kind: "play", by: "ben", card: p7 }),
      line(2, { kind: "play", by: null, card: j2 }),
      line(3, { kind: "play", by: "ana", card: p9 }),
      line(3, { kind: "trick", winner: null, card: j2 }),
      line(3, { kind: "play", by: null, card: m3 }),
    ]
    const timeline = timelineOf(lines)
    const at = P.play + P.trick + P.linger
    expect(timeline.gathers).toEqual([
      {
        plays: [
          { by: "ben", card: p7 },
          { by: null, card: j2 },
          { by: "ana", card: p9 },
        ],
        winner: null,
        at,
      },
    ])
    expect(timeline.entrances.get(p9.id)).toEqual({ by: "ana", delay: 0 })
    expect(timeline.entrances.get(m3.id)).toEqual({ by: null, delay: at + P.gather })
  })

  it("brings each bid card to its seat as it is made, and nothing flies when the bids are shown", () => {
    const timeline = timelineOf([round(1), line(2, { kind: "bid", by: "ana" }), line(3, { kind: "bid", by: "ben", amount: 1 }), line(3, { kind: "bids", bids: [0, 1] })])
    expect([...timeline.bids.entries()]).toEqual([["ben", 0]])
    expect(timeline.entrances.size).toBe(0)
  })

  it("deals a round after the last trick of the one before, which goes back with every card", () => {
    const lines = [
      line(1, { kind: "play", by: "ben", card: p7 }),
      line(2, { kind: "play", by: "ana", card: p9 }),
      line(2, { kind: "trick", winner: "ana", card: p9 }),
      line(2, { kind: "scored", round: 1, cards: 1, bids: [1, 0], tricks: [1, 0], bonus: [0, 0], points: [20, 10] }),
      round(3),
    ]
    const timeline = timelineOf(lines)
    expect(timeline.dealt).toBe(true)
    expect(timeline.cleared.map((play) => play.card.id)).toEqual([p7.id, p9.id])
  })

  it("says when the round was scored, for the cards that earned a bonus", () => {
    const lines = [round(1), line(2, { kind: "play", by: "ana", card: p9 }), line(2, { kind: "trick", winner: "ana", card: p9 }), line(2, { kind: "scored", round: 2, cards: 1, bids: [1, 0], tricks: [1, 0], bonus: [0, 0], points: [20, 10] })]
    expect(timelineOf(lines).scoredAt).toBeCloseTo(P.play + P.trick, 9)
  })

  it("plays nothing for a visitor who asks for less motion: the move is over as it comes", () => {
    const timeline = timelineOf([round(1), line(2, { kind: "play", by: "ben", card: p7 })], true)
    expect(timeline.settle).toBe(0)
    expect(timeline.entrances.size).toBe(0)
  })
})
