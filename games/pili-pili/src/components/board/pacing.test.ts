import type { PiliPiliEvent } from "@pili-pili/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { describe, expect, it } from "vitest"
import { PACE_SETTINGS, timelineOf } from "./pacing"

const play = (v: number, by: string, id: number) => ({ v, event: { kind: "play", by, card: { id, type: `n-${id}` } } }) as LogLine<PiliPiliEvent>
const won = (v: number, winner: string, id: number) => ({ v, event: { kind: "trick", winner, card: { id, type: `n-${id}` } } }) as LogLine<PiliPiliEvent>

describe("the pace of a move", () => {
  it("sends the cards of a trick played together side by side", () => {
    const { entrances } = timelineOf([play(1, "a", 1), play(1, "b", 2), play(1, "c", 3), won(1, "c", 3)])
    expect([...entrances.values()].map(({ delay }) => delay)).toEqual([0, 0, 0])
  })

  it("gathers the trick that lies won before the next card lands", () => {
    const { gathers, entrances } = timelineOf([play(1, "a", 1), play(2, "b", 2), won(2, "b", 2), play(3, "b", 4)])
    expect(gathers).toMatchObject([{ winner: "b", at: PACE_SETTINGS.linger }])
    expect(entrances.get(4)!.delay).toBeCloseTo(PACE_SETTINGS.linger + PACE_SETTINGS.gather)
  })
})
