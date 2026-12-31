import { describe, expect, it } from "vitest"
import { BURST, burstAt, POP, popAt, popEnd, SHAKE, shakeAt, shouldPlay, SINK, SINK_SECONDS, sinkAt } from "./moments-look"

describe("popAt", () => {
  it("is not seen before its delay nor once it is over", () => {
    expect(popAt(0.1, { delay: 0.2 }).visible).toBe(false)
    expect(popAt(popEnd() + 0.01).visible).toBe(false)
    expect(popAt(Infinity).visible).toBe(false)
  })
  it("grows past its size, then settles at it, whole while it is read", () => {
    const peak = Math.max(...Array.from({ length: 30 }, (_, k) => popAt((k / 30) * POP.grow).scale))
    expect(peak).toBeGreaterThan(1.05)
    expect(popAt(POP.grow + 0.1).scale).toBeCloseTo(1, 5)
    expect(popAt(POP.grow + 0.1).opacity).toBe(1)
  })
  it("rises all along and fades at the end", () => {
    expect(popAt(0.1).lift).toBeLessThan(popAt(POP.grow + POP.hold).lift)
    expect(popAt(POP.grow + POP.hold + POP.fade * 0.5).opacity).toBeCloseTo(0.5, 5)
  })
})

describe("burstAt", () => {
  it("runs out and fades over its duration", () => {
    const a = burstAt(0.1)
    const b = burstAt(BURST.duration * 0.8)
    expect(a.visible && b.visible).toBe(true)
    expect(b.radius).toBeGreaterThan(a.radius)
    expect(b.opacity).toBeLessThan(a.opacity)
    expect(burstAt(BURST.duration).visible).toBe(false)
  })
  it("never runs past its reach", () => {
    for (let k = 0; k < 20; k++) expect(burstAt((k / 20) * BURST.duration).radius).toBeLessThanOrEqual(BURST.reach)
  })
})

describe("shakeAt", () => {
  it("is still before, after, and at the very start", () => {
    expect(shakeAt(0)).toBe(0)
    expect(shakeAt(SHAKE.duration)).toBe(0)
    expect(shakeAt(Infinity)).toBe(0)
  })
  it("stays within its amplitude and dies away", () => {
    const early = Math.max(...Array.from({ length: 20 }, (_, k) => Math.abs(shakeAt((k / 20) * SHAKE.duration * 0.4))))
    const late = Math.max(...Array.from({ length: 20 }, (_, k) => Math.abs(shakeAt(SHAKE.duration * (0.7 + (k / 20) * 0.3)))))
    expect(early).toBeLessThanOrEqual(SHAKE.amplitude)
    expect(late).toBeLessThan(early)
  })
})

describe("shouldPlay", () => {
  it("plays a count above zero once", () => {
    expect(shouldPlay(0, null)).toBe(false)
    expect(shouldPlay(1, null)).toBe(true)
    expect(shouldPlay(1, 1)).toBe(false)
    expect(shouldPlay(2, 1)).toBe(true)
  })
})

describe("sinkAt", () => {
  it("opens the hole before the piece moves, and closes it once the piece is gone", () => {
    expect(sinkAt(SINK.open * 0.5)).toMatchObject({ visible: true, depth: 0, tip: 0 })
    expect(sinkAt(SINK.open)).toMatchObject({ open: 1, depth: 0 })
    expect(sinkAt(SINK.open + SINK.fall)).toMatchObject({ open: 1, depth: SINK.depth })
    expect(sinkAt(SINK_SECONDS - 0.02).open).toBeLessThan(0.2)
  })
  it("falls faster and faster", () => {
    const at = (share: number) => sinkAt(SINK.open + SINK.fall * share).depth
    expect(at(1) - at(0.5)).toBeGreaterThan(at(0.5) - at(0))
  })
  it("draws nothing before it begins and once the table is closed", () => {
    expect(sinkAt(-0.1).visible).toBe(false)
    expect(sinkAt(SINK_SECONDS).visible).toBe(false)
    expect(sinkAt(Infinity).visible).toBe(false)
  })
})
