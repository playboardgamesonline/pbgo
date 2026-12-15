import type { PlayerView } from "@skull-king/engine"
import { describe, expect, it } from "vitest"
import { aidInfoOf } from "./aid-info"

const viewWith = (phase: PlayerView["phase"], bid: number | null, tricks: number) =>
  ({ me: { id: "ana", hand: [], bid, playable: [] }, players: [{ id: "ana", tricks }], cards: 5, phase }) as unknown as PlayerView

describe("the aids of Skull King", () => {
  it("tells the tricks against the bid and the points of the bid now, while the tricks are played", () => {
    expect(aidInfoOf(viewWith({ kind: "play", player: "ana", led: null }, 2, 2))).toEqual({ goal: { done: 2, goal: 2 }, score: 40 })
    expect(aidInfoOf(viewWith({ kind: "play", player: "ana", led: null }, 0, 1))).toEqual({ goal: { done: 1, goal: 0 }, score: -50 })
  })

  it("tells nothing before the bid nor between two rounds", () => {
    expect(aidInfoOf(viewWith({ kind: "bid" }, null, 0))).toEqual({})
    expect(aidInfoOf(viewWith({ kind: "between", dealer: "ana", clock: false }, 2, 2))).toEqual({})
  })
})
