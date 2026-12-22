import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { afterRoundMoment, roundMomentPlays, startRoundMoment } from "./round-moment"

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  startRoundMoment(0)
  vi.useRealTimers()
})

describe("the moment of the end of a round", () => {
  it("lasts as long as the table last said", () => {
    startRoundMoment(0.5)
    startRoundMoment(6)
    vi.advanceTimersByTime(5900)
    expect(roundMomentPlays()).toBe(true)
    vi.advanceTimersByTime(200)
    expect(roundMomentPlays()).toBe(false)
  })

  it("holds back what waits for it, once, and nothing when none plays", () => {
    const run = vi.fn()
    afterRoundMoment(run)
    expect(run).toHaveBeenCalledTimes(1)
    startRoundMoment(1)
    afterRoundMoment(run)
    const off = vi.fn()
    afterRoundMoment(off)()
    expect(run).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1100)
    startRoundMoment(1)
    startRoundMoment(0)
    expect(run).toHaveBeenCalledTimes(2)
    expect(off).not.toHaveBeenCalled()
  })
})
