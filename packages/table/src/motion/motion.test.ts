import { describe, expect, it } from "vitest"
import { ease } from "@pbgo/core/components/game/easing"
import { CARD_MOTION, springStep } from "../card/look"
import { CARD_SETTINGS } from "../card/settings"
import { CARD_STATE_SETTINGS } from "../card/states"
import { cardMotionOf, cardStatesOf, flightOf, MOTION, MOTION_CLOCK, MOTION_STYLES, motionDt, staggerOf } from "./motion"

/** Where a spring is after `seconds`, from 0 toward 1, the most it went, and when it was 90 % of the way */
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

const STYLES = Object.values(MOTION_STYLES)

describe("every style of motion", () => {
  it("is calm: a card rises a little, never grows, and is up in more than a tenth of a second", () => {
    for (const style of STYLES) {
      expect(style.hover).toBeLessThanOrEqual(0.06)
      expect(style.select).toBeLessThanOrEqual(0.12)
      expect(style.hover).toBeLessThan(style.select)
      const states = cardStatesOf(style)
      expect(states.hoverScale).toBe(1)
      expect(states.selectedScale).toBe(1)
      expect(run(style.rise.settle, style.rise.bounce, 1).reached).toBeGreaterThan(0.1)
    }
  })

  it("overshoots its place by a hair at most, and goes back down with no bounce", () => {
    for (const style of STYLES) {
      expect(run(style.rise.settle, style.rise.bounce, 1.5).peak - 1).toBeLessThan(0.05)
      expect(run(style.fall.settle, style.fall.bounce, 1.5).peak).toBeLessThanOrEqual(1.0001)
    }
  })

  it("throws a card on a curve that only goes forward, for long enough to be followed", () => {
    for (const style of STYLES) {
      const flight = flightOf(style)
      let last = 0
      for (let i = 1; i <= 50; i++) {
        const y = ease(flight.easing!, i / 50)
        expect(y).toBeGreaterThanOrEqual(last - 1e-9)
        last = y
      }
      expect(style.travel.least).toBeGreaterThanOrEqual(0.5)
      expect(style.travel.most).toBeGreaterThan(style.travel.least)
    }
  })

  it("says what can be chosen with light that comes on faster than it goes, and never breathes", () => {
    for (const style of STYLES) {
      expect(style.light.on).toBeLessThan(style.light.off)
      expect(style.light.targetable).toBeLessThan(style.light.hover)
      expect(cardStatesOf(style).bloomPulse).toBe(0)
    }
  })
})

describe("staggerOf", () => {
  it("spaces a short row by a step", () => {
    expect([0, 1, 2].map((i) => staggerOf(i, 3, { step: 0.05, most: 0.3 }))).toEqual([0, 0.05, 0.1])
  })

  it("packs a long row into the most it may take", () => {
    expect(staggerOf(19, 20, { step: 0.05, most: 0.3 })).toBeCloseTo(0.3, 6)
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

describe("the kit's motion", () => {
  it("is the Supple style: the card states, the flights and the landings hold its numbers", () => {
    expect(MOTION).toBe(MOTION_STYLES.supple)
    const states = cardStatesOf(MOTION)
    for (const [key, value] of Object.entries(states)) expect(CARD_STATE_SETTINGS[key as keyof typeof CARD_STATE_SETTINGS], key).toBeCloseTo(key === "liftBounce" ? MOTION.rise.bounce : (value as number), 6)
    const { easing, ...flight } = flightOf(MOTION)
    for (const [key, value] of Object.entries(flight)) expect(CARD_SETTINGS[key as keyof typeof CARD_SETTINGS], key).toBeCloseTo(value as number, 6)
    for (const t of [0.1, 0.3, 0.5, 0.8]) expect(ease(CARD_SETTINGS.easing, t)).toBeCloseTo(ease(easing!, t), 4)
    expect(CARD_MOTION).toEqual(cardMotionOf(MOTION))
    expect(CARD_SETTINGS.gloss).toBe(0)
  })
})
