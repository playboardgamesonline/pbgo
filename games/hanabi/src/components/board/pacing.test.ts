import type { HanabiEvent } from "@hanabi/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { describe, expect, it } from "vitest"
import { dealSeconds, PACE_SETTINGS, timelineOf } from "./pacing"

const line = (v: number, event: HanabiEvent): LogLine<HanabiEvent> => ({ v, event }) as LogLine<HanabiEvent>
const card = (id: number, type: string) => ({ id, type }) as never

describe("the pace of a move", () => {
  it("holds the opening for the deal: one card after the other, a `deal` apart, before the first player plays", () => {
    const timeline = timelineOf([line(1, { kind: "start", first: "ana" })], 15)
    expect(timeline.opening).toBe(true)
    expect(timeline.settle).toBeGreaterThanOrEqual(dealSeconds(15))
    expect(dealSeconds(15)).toBeCloseTo(14 * PACE_SETTINGS.deal, 9)
  })

  it("brings the card drawn after the card played has landed, from the draw pile", () => {
    const timeline = timelineOf([line(1, { kind: "start", first: "ana" }), line(2, { kind: "play", by: "ana", card: card(3, "red-1") }), line(2, { kind: "draw", by: "ana", card: 9 })], 15)
    expect(timeline.opening).toBe(false)
    expect(timeline.drawn.get(9)).toBeCloseTo(PACE_SETTINGS.play, 9)
    expect(timeline.settle).toBeCloseTo(PACE_SETTINGS.play + Math.max(PACE_SETTINGS.draw, PACE_SETTINGS.landing), 9)
  })

  it("lifts the cards a piece of information points at for the time it takes to see them", () => {
    const timeline = timelineOf([line(4, { kind: "clue", by: "ana", to: "ben", cards: [3, 7], color: "red" })], 15)
    expect(timeline.pointed).toEqual([{ ids: [3, 7], at: 0, duration: PACE_SETTINGS.clue }])
    expect(timeline.settle).toBeCloseTo(PACE_SETTINGS.clue, 9)
  })

  it("turns the Error tiles once the card of a mistake has gone to the discard pile, and lays the burst of a firework when it is completed", () => {
    const mistake = timelineOf([line(5, { kind: "mistake", by: "ana", card: card(3, "red-4"), mistakes: 1 })], 15)
    expect(mistake.mistakeAt).toBeGreaterThan(0)
    const complete = timelineOf([line(6, { kind: "play", by: "ana", card: card(3, "red-5") }), line(6, { kind: "complete", color: "red", bonus: true })], 15)
    expect(complete.bursts.get("red")).toBeCloseTo(PACE_SETTINGS.play, 9)
  })

  it("paces the last move only, and nothing at all for a visitor who asks for less motion", () => {
    const lines = [line(1, { kind: "start", first: "ana" }), line(2, { kind: "clue", by: "ana", to: "ben", cards: [1], value: 1 }), line(3, { kind: "discard", by: "ben", card: card(2, "blue-2") })]
    expect(timelineOf(lines, 15).pointed).toEqual([])
    const instant = timelineOf(lines, 15, true)
    expect(instant.settle).toBe(0)
    expect(instant.drawn.size + instant.pointed.length).toBe(0)
  })
})
