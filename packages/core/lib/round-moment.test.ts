import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { afterRoundMoment, dealWaits, holdPlay, playHeld, releasePlay, roundMomentPlays, startOpeningMoment, startRoundMoment } from "./round-moment"

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  startRoundMoment(0)
  releasePlay()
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

describe("the deal waits", () => {
  it("while the table opens and while a round is put away, and the opening is no end of a round", () => {
    startOpeningMoment(2)
    expect([dealWaits(), roundMomentPlays()]).toEqual([true, false])
    vi.advanceTimersByTime(2100)
    expect(dealWaits()).toBe(false)
    startRoundMoment(1)
    expect(dealWaits()).toBe(true)
    startRoundMoment(0)
    expect(dealWaits()).toBe(false)
  })
})

describe("nobody plays before the table is ready", () => {
  it("is held until the last thing that holds it is over, whatever the order they say so", () => {
    holdPlay(4)
    holdPlay(6)
    holdPlay(5)
    vi.advanceTimersByTime(5900)
    expect(playHeld()).toBe(true)
    vi.advanceTimersByTime(200)
    expect(playHeld()).toBe(false)
  })

  it("is held while a round is put away, and stays held by the cards dealt after it", () => {
    startRoundMoment(2)
    expect(playHeld()).toBe(true)
    holdPlay(3)
    vi.advanceTimersByTime(2100)
    expect(roundMomentPlays()).toBe(false)
    expect(playHeld()).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(playHeld()).toBe(false)
  })

  it("says whose turn it is only once the play is open", () => {
    const run = vi.fn()
    holdPlay(1)
    afterRoundMoment(run)
    expect(run).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1100)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it("opens at once when the table goes away", () => {
    holdPlay(10)
    releasePlay()
    expect(playHeld()).toBe(false)
  })
})
