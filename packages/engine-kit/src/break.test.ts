import { describe, expect, it } from "vitest"
import { breakDeadline, isNextRound, NEXT_ROUND, ROUND_BREAK_SECONDS, startBreak } from "./break"
import { SYSTEM_PLAYER } from "./deadline"

describe("the break between two rounds", () => {
  it("lasts the count of the round and the time to read it", () => {
    expect(startBreak(1000)).toEqual({ endsAt: 1000 + ROUND_BREAK_SECONDS * 1000, seconds: ROUND_BREAK_SECONDS })
    expect(startBreak(1000, 4)).toEqual({ endsAt: 1000 + (4 + ROUND_BREAK_SECONDS) * 1000, seconds: 4 + ROUND_BREAK_SECONDS })
  })

  it("has no clock when the time is not known", () => {
    expect(startBreak(undefined, 4)).toBeNull()
    expect(breakDeadline(null)).toBeNull()
    expect(breakDeadline(undefined)).toBeNull()
  })

  it("refuses a count that is not a length", () => {
    expect(() => startBreak(0, -1)).toThrow(RangeError)
    expect(() => startBreak(0, Number.NaN)).toThrow(RangeError)
  })

  it("ends with the clock's action that starts the next round, at the time the break ends", () => {
    const timer = startBreak(5000, 2)!
    expect(breakDeadline(timer)).toEqual({ at: timer.endsAt, action: { type: NEXT_ROUND, playerId: SYSTEM_PLAYER, at: timer.endsAt } })
  })

  it("tells the clock's action from a player who sends its type", () => {
    expect(isNextRound({ type: NEXT_ROUND, playerId: SYSTEM_PLAYER })).toBe(true)
    expect(isNextRound({ type: NEXT_ROUND, playerId: "ana" })).toBe(false)
    expect(isNextRound({ type: "deal", playerId: SYSTEM_PLAYER })).toBe(false)
  })
})
