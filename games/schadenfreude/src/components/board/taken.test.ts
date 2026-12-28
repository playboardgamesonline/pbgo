import { type Card, type CardId, cardOf, type PlayerView } from "@schadenfreude/engine"
import { describe, expect, it } from "vitest"
import { stageAt, timelineOf } from "./pacing"
import { shownAt } from "./taken"

const card = (id: CardId): Card => cardOf(id)
const player = (id: string, pile: CardId[]) => ({ id, cards: 3, pile: pile.map(card), pending: 0, total: 0 })

// Axes are led: 9, 7, then a potion 4 and a dagger 2. The 7 takes, with the 4 and the 2; bea had a helm 4, which leaves with the potion
const view = {
  players: [player("ann", ["dagger:9"]), player("bea", ["dagger:2", "axe:7"])],
  trick: [],
  lastTrick: {
    plays: [
      { playerId: "ann", card: card("axe:9") },
      { playerId: "bea", card: card("axe:7") },
      { playerId: "cid", card: card("potion:4") },
      { playerId: "dan", card: card("dagger:2") },
    ],
    winner: "bea",
    kept: ["axe:7", "potion:4", "dagger:2"],
    cancelled: ["helm:4", "potion:4"],
  },
} as unknown as PlayerView
const pileOf = (stage: Parameters<typeof shownAt>[1]) => shownAt(view, stage, card).piles.get("bea")!.map((each) => each.id)

describe("a trick that is taken", () => {
  it("stays whole first, its winner's card lit, their cards as they were", () => {
    const shown = shownAt(view, "read", card)
    expect(shown.trick).toHaveLength(4)
    expect(shown.winning).toBe("axe:7")
    expect(pileOf("read")).toEqual(["helm:4"])
  })

  it("goes to its winner, the pair still there", () => {
    const shown = shownAt(view, "taken", card)
    expect(shown.trick).toHaveLength(0)
    expect(pileOf("taken")).toEqual(["dagger:2", "helm:4", "potion:4", "axe:7"])
    expect([...shown.leaving]).toEqual(["helm:4", "potion:4"])
  })

  it("ends as the view says", () => {
    expect(pileOf("done")).toEqual(["dagger:2", "axe:7"])
  })

  it("is put away at once when the next one begins", () => {
    const next = { ...view, trick: [{ playerId: "bea", card: card("helm:1") }] } as PlayerView
    expect(shownAt(next, "read", card).trick).toHaveLength(1)
    expect(shownAt(next, "read", card).leaving.size).toBe(0)
  })
})

describe("the pace of a taking", () => {
  const line = (event: unknown) => ({ v: 4, event }) as never
  const lines = (cancelled: CardId[]) => [line({ type: "play", playerId: "dan", card: "dagger:2" }), line({ type: "trick", playerId: "bea", kept: [], cancelled, discarded: [] })]

  it("lets the pair be seen before it leaves, and is over after that", () => {
    const { taking, settle, entrances } = timelineOf(lines(["helm:4", "potion:4"]))
    expect(entrances.get("dagger:2")).toEqual({ by: "dan", delay: 0 })
    expect(taking!.leaveAt).toBeGreaterThan(taking!.gatherAt)
    expect(settle).toBeGreaterThan(taking!.leaveAt)
    expect([0, taking!.gatherAt, taking!.leaveAt].map((at) => stageAt(taking, at))).toEqual(["read", "taken", "done"])
  })

  it("skips that step when nothing is cancelled", () => {
    const { taking } = timelineOf(lines([]))
    expect(taking!.leaveAt).toBe(taking!.gatherAt)
    expect(stageAt(taking, taking!.gatherAt)).toBe("done")
  })
})
