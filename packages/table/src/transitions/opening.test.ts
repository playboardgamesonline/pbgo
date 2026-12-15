import { describe, expect, it } from "vitest"
import { openingTimes } from "./opening"
import { TRANSITIONS } from "./settings"

describe("openingTimes", () => {
  it("starts everything once the start screen goes, and deals only once everything is in place and the camera still", () => {
    const s = TRANSITIONS.opening
    const t = openingTimes({ names: 4, pile: 14, mat: true, tokens: 8 })
    expect(t.camera).toBe(s.hold)
    expect(t.pile).toBeGreaterThanOrEqual(t.camera)
    expect(t.mat).not.toBeNull()
    for (let i = 1; i < t.names.length; i++) expect(t.names[i]).toBeGreaterThan(t.names[i - 1]!)
    expect(t.tokens[0]).toBeGreaterThan(t.names.at(-1)!)
    expect(t.ready).toBeGreaterThanOrEqual(t.still)
    expect(t.ready).toBeGreaterThanOrEqual(t.pileEnd)
    expect(t.ready).toBeGreaterThanOrEqual(t.mat! + s.unroll)
    expect(t.ready).toBeGreaterThanOrEqual(t.tokens.at(-1)! + s.nameRise)
    expect(t.deal).toBeCloseTo(t.ready + s.gap)
  })

  it("has no mat for a game without one", () => {
    expect(openingTimes({ names: 3, pile: 10 }).mat).toBeNull()
  })
})
