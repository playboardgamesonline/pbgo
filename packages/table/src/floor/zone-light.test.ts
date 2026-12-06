import { Color } from "three"
import { describe, expect, it } from "vitest"
import { CARD_STATE_SETTINGS, CARD_STATES, effectiveState, NO_TOUCH, stateLook } from "../card/states"
import { AURA, AURA_FIELDS, AURA_LOOK, AURA_SHAPE, auraPlane, BAND, bandTarget, CHOICE_GLOW, choiceGlow, CLEAN_ZONE, tint } from "./zone-light"

describe("how big an aura is", () => {
  it("is the zone, bigger by the reach of the glow on every side", () => {
    expect(auraPlane({ width: 6, depth: 2.4 })).toEqual({ width: 6 + 2 * AURA_SHAPE.reach, depth: 2.4 + 2 * AURA_SHAPE.reach })
    expect(auraPlane({ width: 6, depth: 2.4 }, 1)).toEqual({ width: 8, depth: 4.4 })
  })

  it("keeps its rim inside the plane: the glow has room to fade out before the edge", () => {
    expect(AURA_SHAPE.reach).toBeGreaterThan(AURA_SHAPE.inset)
    expect(AURA_LOOK.radius).toBeGreaterThan(0)
  })
})

describe("the look of an aura", () => {
  it("has a knob for each of its settings, and each default is inside its knob's range", () => {
    expect(Object.keys(AURA_FIELDS).sort()).toEqual(Object.keys(AURA_LOOK).sort())
    for (const [key, [, min, max]] of Object.entries(AURA_FIELDS)) {
      const value = AURA_LOOK[key as keyof typeof AURA_LOOK]
      expect(value).toBeGreaterThanOrEqual(min)
      expect(value).toBeLessThanOrEqual(max)
    }
  })

  it("is not drawn at all below a strength nobody can see, and settles in a fraction of a second", () => {
    expect(AURA.hidden).toBeLessThan(0.05)
    expect(AURA.settle).toBeGreaterThan(0)
    expect(AURA.settle).toBeLessThan(1)
  })
})

describe("the light of a zone that can be chosen", () => {
  it("is lit while the zone can be chosen, brighter under the pointer or the keyboard focus, brightest while it is pressed, the states of a card", () => {
    const at = (touch: Partial<typeof NO_TOUCH>) => choiceGlow(effectiveState("interactive", { ...NO_TOUCH, ...touch }))
    expect(at({})).toBe(CHOICE_GLOW.interactive)
    expect(at({ hovered: true })).toBe(CHOICE_GLOW.hover)
    expect(at({ focused: true })).toBe(CHOICE_GLOW.hover)
    expect(at({ hovered: true, pressed: true })).toBe(CHOICE_GLOW.pressed)
    expect(CHOICE_GLOW.interactive).toBeLessThan(CHOICE_GLOW.hover)
    expect(CHOICE_GLOW.hover).toBeLessThan(CHOICE_GLOW.pressed)
  })

  it("has no light in a state that is not a choice", () => {
    for (const state of CARD_STATES) expect(choiceGlow(state) > 0, state).toBe(stateLook(state).theme !== null)
    expect(choiceGlow("base")).toBe(0)
    expect(choiceGlow("disabled")).toBe(0)
    expect(choiceGlow("out")).toBe(0)
  })

  it("is seen at rest: as strong as an aura's usual glow, whatever the game's cards look like, where a card that can be chosen may be barely lit", () => {
    // a game may turn the bloom of its cards down to almost nothing (`CardLook`: Odin's look, a twelfth of a full light, then a third of it); the light of a zone that can be chosen does not read the look of the cards
    const faintCard = 0.12 * 0.35
    expect(faintCard).toBeLessThan(CARD_STATE_SETTINGS.interactiveBloom * CARD_STATE_SETTINGS.bloomOpacity)
    expect(CHOICE_GLOW.interactive).toBeGreaterThan(0.5)
    expect(CHOICE_GLOW.interactive).toBeGreaterThan(faintCard * 10)
  })

  it("is the clean light of a zone of a card game: a crisp line, a faint flat fill and a tight glow, no halo, no stars, no shimmer", () => {
    expect(CLEAN_ZONE.stroke).toBeGreaterThan(0)
    expect(CLEAN_ZONE.fill).toBeGreaterThan(0)
    expect(CLEAN_ZONE.fill).toBeLessThan(0.3)
    expect(CLEAN_ZONE.blur).toBeLessThan(AURA_LOOK.blur)
    expect([CLEAN_ZONE.halo, CLEAN_ZONE.stars, CLEAN_ZONE.shimmer]).toEqual([0, 0, 0])
    // each value is inside the range of its knob
    for (const [key, value] of Object.entries(CLEAN_ZONE)) {
      const [, min, max] = AURA_FIELDS[key as keyof typeof AURA_FIELDS]
      expect(value, key).toBeGreaterThanOrEqual(min as number)
      expect(value, key).toBeLessThanOrEqual(max as number)
    }
  })
})

describe("how strong a band is aimed to be", () => {
  it("swells and dims about its strength by a share of it, never above or below that", () => {
    const strength = 2
    const targets = Array.from({ length: 400 }, (_, i) => bandTarget(strength, i * 0.03))
    expect(Math.max(...targets)).toBeCloseTo(strength * (1 + BAND.pulse), 1)
    expect(Math.min(...targets)).toBeCloseTo(strength * (1 - BAND.pulse), 1)
  })

  it("is its strength itself where the pulse is nothing, and with reduced motion", () => {
    expect(bandTarget(0.7, 1.3, { pulse: 0 })).toBe(0.7)
    for (const time of [0, 0.4, 2.2]) expect(bandTarget(0.7, time, { pulse: 0.5 }, true)).toBe(0.7)
  })

  it("takes the pulse and the speed a game gives", () => {
    // a quarter of a swing at a speed of 2 radians a second
    const time = Math.PI / 4
    expect(bandTarget(1, time, { pulse: 0.5, speed: 2 })).toBeCloseTo(1.5)
  })

  it("is nothing for a strength of nothing, whatever it does", () => {
    for (const time of [0, 1, 7]) expect(bandTarget(0, time)).toBe(0)
  })
})

describe("setting a colour only when it changed", () => {
  it("sets it the first time and again for another colour", () => {
    const color = new Color()
    tint(color, "#ff0000")
    expect(color.getHexString()).toBe("ff0000")
    tint(color, "#00ff00")
    expect(color.getHexString()).toBe("00ff00")
  })

  it("leaves what was set elsewhere alone while the text is the same", () => {
    const color = new Color()
    tint(color, "#ff0000")
    color.set("#0000ff")
    tint(color, "#ff0000")
    // the same text as the last, so nothing was parsed again
    expect(color.getHexString()).toBe("0000ff")
  })
})
