import { describe, expect, it } from "vitest"
import { mayTakeBack, publicTakeBack, TAKE_BACK_GRACE_MS, TAKE_BACK_MS, TAKEN_BACK_NOTICE_MS, type TakeBackRecord } from "./take-back"

const move: TakeBackRecord = { player: "ann", version: 5, at: 1_000, taken: false }

describe("the last move of a table", () => {
  it("is offered back to its player alone, for what is left of the time", () => {
    expect(publicTakeBack(move, 5, "ann", 3_000)).toEqual({ playerId: "ann", state: "open", inMs: TAKE_BACK_MS - 2_000 })
    expect(publicTakeBack(move, 5, "bob", 3_000)).toBeNull()
    expect(publicTakeBack(move, 5, null, 3_000)).toBeNull()
    expect(publicTakeBack(move, 5, "ann", 1_000 + TAKE_BACK_MS)).toBeNull()
  })

  it("is worth nothing once the table has moved on", () => {
    expect(publicTakeBack(move, 6, "ann", 1_000)).toBeNull()
    expect(mayTakeBack(move, 6, "ann", 1_000)).toBe(false)
  })

  it("never lasts longer than the time when the clock of the database is ahead", () => {
    expect(publicTakeBack(move, 5, "ann", 0)?.inMs).toBe(TAKE_BACK_MS)
  })

  it("is said to everybody once taken back, for a moment", () => {
    const taken = { ...move, version: 6, taken: true }
    for (const viewer of ["ann", "bob", null]) expect(publicTakeBack(taken, 6, viewer, 1_000)).toEqual({ playerId: "ann", state: "taken", inMs: TAKEN_BACK_NOTICE_MS })
    expect(mayTakeBack(taken, 6, "ann", 1_000)).toBe(false)
  })

  it("can still be taken back by a press that left in time and arrives late", () => {
    expect(mayTakeBack(move, 5, "ann", 1_000 + TAKE_BACK_MS + TAKE_BACK_GRACE_MS)).toBe(true)
    expect(mayTakeBack(move, 5, "ann", 1_001 + TAKE_BACK_MS + TAKE_BACK_GRACE_MS)).toBe(false)
    expect(mayTakeBack(move, 5, "bob", 1_000)).toBe(false)
    expect(mayTakeBack(null, 5, "ann", 1_000)).toBe(false)
  })
})
