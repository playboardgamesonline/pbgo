import type { TimeBombEvent } from "@time-bomb/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { describe, expect, it } from "vitest"
import { PACE_SETTINGS, placeKey, timelineOf } from "./pacing"

const P = PACE_SETTINGS
const line = (v: number, event: TimeBombEvent): LogLine<TimeBombEvent> => ({ v, event })
const wire = (id: number, type: "safe" | "defusing" | "bomb") => ({ id, type })
const PLAYERS = ["a", "b", "c", "d"]

/** The lines of the opening of a game: the roles, then the first round and what each player looked at */
const opening = (v = 1): LogLine<TimeBombEvent>[] => [
  ...PLAYERS.map((player) => line(v, { kind: "role", player })),
  line(v, { kind: "round", number: 1, wires: 5, holder: "c" }),
  ...PLAYERS.map((player) => line(v, { kind: "look", player })),
]

describe("the pace of a move", () => {
  it("deals the roles one after the other, then the wires round the table from the first player of the round, one card to each in turn", () => {
    const timeline = timelineOf(opening())
    expect([...timeline.roles.values()]).toEqual(PLAYERS.map((_, i) => i * P.role))
    // the deal starts once the roles are out and the round has had its moment, with the holder, then the players after them clockwise
    const start = PLAYERS.length * P.role + P.round
    expect(timeline.dealt.get(placeKey(1, "c", 0))).toBeCloseTo(start)
    expect(timeline.dealt.get(placeKey(1, "d", 0))).toBeCloseTo(start + P.deal)
    expect(timeline.dealt.get(placeKey(1, "a", 0))).toBeCloseTo(start + 2 * P.deal)
    expect(timeline.dealt.get(placeKey(1, "b", 0))).toBeCloseTo(start + 3 * P.deal)
    expect(timeline.dealt.get(placeKey(1, "c", 1))).toBeCloseTo(start + 4 * P.deal)
    expect(timeline.dealt.size).toBe(20)
    // the move is over when the last card has landed
    expect(timeline.settle).toBeCloseTo(start + 19 * P.deal + P.landing)
  })

  it("sends a wire cut from its place at once, and deals the next round once it has landed", () => {
    const lines = [
      ...opening(),
      line(2, { kind: "cut", by: "c", from: "a", position: 3, wire: wire(77, "safe") }),
      line(2, { kind: "round", number: 2, wires: 4, holder: "a" }),
      ...PLAYERS.map((player) => line(2, { kind: "look", player })),
    ]
    const timeline = timelineOf(lines)
    expect(timeline.v).toBe(2)
    expect(timeline.cuts.get(77)).toEqual({ from: "a", position: 3, delay: 0 })
    // the opening's cards are an older move: only the last one is paced
    expect(timeline.roles.size).toBe(0)
    expect(timeline.dealt.get(placeKey(2, "a", 0))).toBeCloseTo(P.cut + P.round)
    expect(timeline.dealt.get(placeKey(2, "d", 3))).toBeCloseTo(P.cut + P.round + 15 * P.deal)
    expect(timeline.revealAt).toBeNull()
  })

  it("turns everything face up at the end once the last wire has landed", () => {
    const lines = [
      ...opening(),
      line(2, { kind: "cut", by: "c", from: "b", position: 0, wire: wire(5, "bomb") }),
      line(2, { kind: "reveal", roles: [], aside: null, wires: [] }),
      line(2, { kind: "over", winner: "moriarty", how: "exploded", winners: ["b"] }),
    ]
    const timeline = timelineOf(lines)
    expect(timeline.revealAt).toBeCloseTo(P.cut)
    expect(timeline.settle).toBeCloseTo(Math.max(P.cut + P.reveal + P.over, P.cut + P.landing))
  })

  it("plays nothing for a visitor who asks for less motion", () => {
    const timeline = timelineOf([...opening(), line(2, { kind: "cut", by: "c", from: "a", position: 0, wire: wire(1, "safe") })], true)
    expect(timeline.settle).toBe(0)
    expect(timeline.cuts.size).toBe(0)
    expect(timeline.dealt.size).toBe(0)
  })
})
