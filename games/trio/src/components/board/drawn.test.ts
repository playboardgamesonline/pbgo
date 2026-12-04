import { GAME } from "@trio/engine"
import { describe, expect, it } from "vitest"
import { drawnOf, momentOf } from "./drawn"
import { timelineOf } from "./pacing"
import { playOut, tableOf } from "./table.test-utils"

/** Three players: p0 holds a 1, two 4s and a 9; p1 a 2 and two 12s; p2 a 3 and a 5; the middle a 4, a 6 and a 7 */
const table = () => tableOf({ hands: [[1, 4, 4, 9], [2, 12, 12], [3, 5]], middle: [4, 6, 7] })

describe("the table as it is drawn", () => {
  it("is the view while a turn goes on: a card of the middle face up in its place, a card of a hand face up in front of its player, out of the end it left", () => {
    const { state } = playOut(table(), [{ place: 0 }])
    const after = playOut(table(), [{ target: "p1", end: "lowest" }])
    const view = GAME.view(state, "p0")
    const drawn = drawnOf(view, null)
    expect(drawn.middle[0]).toEqual({ kind: "up", face: view.shown[0]!.card })
    expect(drawn.middle[1]).toEqual({ kind: "down", known: null })
    const other = drawnOf(GAME.view(after.state, "p0"), null)
    expect(other.shown.get("p1")!.map((card) => card.card.number)).toEqual([2])
    expect(other.hands.get("p1")).toEqual({ count: 2, low: 1, high: 0 })
    expect(other.mine.map((face) => face.number)).toEqual([1, 4, 4, 9])
  })

  it("keeps the cards of a turn that failed where they were revealed, face up, while the move plays out, out of the hands the view counts them back in (reading 6)", () => {
    const { state, log } = playOut(table(), [{ target: "p0", end: "highest" }, { target: "p2", end: "lowest" }])
    const view = GAME.view(state, "p0")
    // the view has put them back already
    expect(view.missed.map((card) => card.card.number)).toEqual([9, 3])
    expect(view.players[0]!.cards).toBe(4)
    const moment = momentOf(view, timelineOf(log, 36).ending)
    expect(moment?.kind).toBe("miss")
    const drawn = drawnOf(view, moment)
    expect(drawn.shown.get("p0")!.map((card) => card.card.number)).toEqual([9])
    expect(drawn.shown.get("p2")!.map((card) => card.card.number)).toEqual([3])
    expect(drawn.hands.get("p0")).toEqual({ count: 3, low: 0, high: 1 })
    expect(drawn.hands.get("p2")).toEqual({ count: 1, low: 1, high: 0 })
    expect(drawn.mine.map((face) => face.number)).toEqual([1, 4, 4])
  })

  it("puts them back once the move is over: a card of the middle turns back down with its face known until the next player begins", () => {
    const { state, log } = playOut(table(), [{ place: 1 }, { place: 2 }])
    const view = GAME.view(state, "p1")
    const during = drawnOf(view, momentOf(view, timelineOf(log, 36).ending))
    expect(during.middle[1]).toMatchObject({ kind: "up" })
    expect(during.middle[2]).toMatchObject({ kind: "up" })
    const after = drawnOf(view, null)
    expect(after.middle[1]).toEqual({ kind: "down", known: view.missed[0]!.card })
    // the next player begins: nothing of them is known any more
    const next = playOut(state, [{ place: 0 }])
    expect(drawnOf(GAME.view(next.state, "p1"), null).middle[1]).toEqual({ kind: "down", known: null })
  })

  it("keeps a trio where its cards were revealed while the move plays out, and out of the trios of the player who won it until then", () => {
    // the 4 of the middle, then p0's two 4s from the low end of their hand
    const rigged = tableOf({ hands: [[4, 4, 9], [2, 12], [3]], middle: [4, 6] })
    const won = playOut(rigged, [{ place: 0 }, { target: "p0", end: "lowest" }, { target: "p0", end: "lowest" }])
    const view = GAME.view(won.state, "p1")
    expect(view.players[0]!.trios).toHaveLength(1)
    const moment = momentOf(view, timelineOf(won.log, 36).ending)
    expect(moment?.kind).toBe("trio")
    const drawn = drawnOf(view, moment)
    expect(drawn.trios.get("p0")).toEqual([])
    expect(drawn.middle[0]).toMatchObject({ kind: "up", face: { number: 4 } })
    expect(drawn.shown.get("p0")!.map((card) => card.card.number)).toEqual([4, 4])
    expect(drawnOf(view, null).trios.get("p0")).toHaveLength(1)
    // a log that does not hold the whole turn tells no moment
    expect(momentOf(view, { kind: "trio", by: "p0", number: 4, sources: [{ place: 0 }] })).toBeNull()
  })
})
