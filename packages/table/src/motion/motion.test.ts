import { describe, expect, it } from "vitest"
import { springStep } from "../card/look"
import { MOTION, MOTION_CARD_STATES, motionDt, MOTION_CLOCK, staggerOf } from "./motion"

/** Where a spring is after `seconds`, from 0 toward 1, and the most it went */
function run(settle: number, bounce: number, seconds: number) {
  let state = { value: 0, velocity: 0 }
  let peak = 0
  let reached = Infinity
  for (let t = 0; t < seconds; t += 1 / 120) {
    state = springStep(state.value, state.velocity, 1, settle, bounce, 1 / 120)
    peak = Math.max(peak, state.value)
    if (state.value >= 0.9 && reached === Infinity) reached = t
  }
  return { value: state.value, peak, reached }
}

describe("the springs of the motion language", () => {
  it("snap: the card is most of the way up in a seventh of a second, a hair past its place, and still in a third", () => {
    const { settle, bounce } = MOTION.spring.snap
    const { reached, peak } = run(settle, bounce, 1)
    expect(reached).toBeGreaterThan(0.1)
    expect(reached).toBeLessThan(0.18)
    expect(peak - 1).toBeGreaterThan(0.01)
    expect(peak - 1).toBeLessThan(0.06)
    expect(Math.abs(run(settle, bounce, 0.34).value - 1)).toBeLessThan(0.03)
  })

  it("release: the card goes back down with no bounce", () => {
    const { settle, bounce } = MOTION.spring.release
    expect(run(settle, bounce, 1).peak).toBeLessThanOrEqual(1.0001)
  })
})

describe("the distances", () => {
  it("a card under the pointer rises less than a picked one, and neither grows", () => {
    expect(MOTION_CARD_STATES.hoverLift!).toBeLessThan(MOTION_CARD_STATES.selectedLift!)
    expect(MOTION_CARD_STATES.selectedLift!).toBeLessThanOrEqual(0.15)
    expect(MOTION_CARD_STATES.hoverScale).toBe(1)
    expect(MOTION_CARD_STATES.selectedScale).toBe(1)
  })

  it("the light says the state: targetable < hover < pressed, and nothing breathes", () => {
    expect(MOTION.light.targetable).toBeLessThan(MOTION.light.hover)
    expect(MOTION.light.hover).toBeLessThan(MOTION.light.pressed)
    expect(MOTION_CARD_STATES.bloomPulse).toBe(0)
  })
})

describe("staggerOf", () => {
  it("spaces a short row by a step", () => {
    expect([0, 1, 2].map((i) => staggerOf(i, 3))).toEqual([0, MOTION.stagger.step, MOTION.stagger.step * 2])
  })

  it("packs a long row into the most it may take", () => {
    expect(staggerOf(19, 20)).toBeCloseTo(MOTION.stagger.most, 6)
    expect(staggerOf(0, 1)).toBe(0)
  })
})

describe("the clock", () => {
  it("scales a frame", () => {
    MOTION_CLOCK.scale = 0.25
    expect(motionDt(0.016)).toBeCloseTo(0.004, 6)
    MOTION_CLOCK.scale = 1
    expect(motionDt(0.016)).toBe(0.016)
  })
})
