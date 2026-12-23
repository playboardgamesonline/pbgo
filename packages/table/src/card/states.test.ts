import { describe, expect, it } from "vitest"
import { AT_REST, atRest, CARD_STATE_FIELDS, CARD_STATE_SETTINGS, CARD_STATES, type CardState, cardRise, effectiveState, haloSide, isPressable, leanOf, missFlare, stateLook, type Touch } from "./states"

const NONE: Touch = { hovered: false, focused: false, pressed: false }

describe("leanOf", () => {
  it("dips the side the pointer is on, away from the viewer, whichever face they see", () => {
    expect(leanOf({ u: 1, v: 0 }, true, 0.1)).toEqual({ x: 0, y: 0.1 })
    expect(leanOf({ u: 0, v: 1 }, true, 0.1)).toEqual({ x: -0.1, y: 0 })
    expect(leanOf({ u: 1, v: 0 }, false, 0.1).y).toBe(-0.1)
  })

  it("lies flat with no pointer on it, and never leans further than its edge asks", () => {
    expect(leanOf(null, true)).toEqual({ x: 0, y: 0 })
    expect(leanOf({ u: 4, v: 0 }, true, 0.1).y).toBe(0.1)
  })
})

describe("the state a card is drawn in", () => {
  it("is the one the game says, while nobody touches the card", () => {
    for (const state of CARD_STATES) expect(effectiveState(state, NONE)).toBe(state)
  })

  it("raises a card that can be chosen to hover under the pointer or the keyboard focus, and to pressed while it is pressed", () => {
    expect(effectiveState("ready", { ...NONE, hovered: true })).toBe("hover")
    expect(effectiveState("interactive", { ...NONE, hovered: true })).toBe("hover")
    expect(effectiveState("interactive", { ...NONE, focused: true })).toBe("hover")
    expect(effectiveState("interactive", { ...NONE, hovered: true, pressed: true })).toBe("pressed")
    expect(effectiveState("interactive", { ...NONE, pressed: true })).toBe("pressed")
  })

  it("keeps a picked card picked under the pointer, and only dips it while it is pressed", () => {
    expect(effectiveState("selected", { ...NONE, hovered: true })).toBe("selected")
    expect(effectiveState("selected", { ...NONE, focused: true })).toBe("selected")
    expect(effectiveState("selected", { ...NONE, hovered: true, pressed: true })).toBe("pressed")
  })

  it("lets a game force hover and pressed on a card whose zone the pointer is over", () => {
    expect(effectiveState("hover", NONE)).toBe("hover")
    expect(effectiveState("hover", { ...NONE, pressed: true })).toBe("pressed")
    expect(effectiveState("pressed", NONE)).toBe("pressed")
  })

  it("lets the visitor do nothing to a card that is not chosen, disabled or out", () => {
    for (const state of ["base", "disabled", "out"] as CardState[]) {
      expect(effectiveState(state, { hovered: true, focused: true, pressed: true })).toBe(state)
    }
  })

  it("is pressed only for the states that can be chosen", () => {
    expect(CARD_STATES.filter(isPressable)).toEqual(["ready", "interactive", "hover", "pressed", "selected"])
  })
})

describe("what a state does to a card", () => {
  const look = (state: CardState) => stateLook(state)

  it("lights nothing for a card that lies as it is, is disabled or is out", () => {
    for (const state of ["base", "disabled", "out"] as CardState[]) {
      expect(look(state).bloom).toBe(0)
      expect(look(state).theme).toBeNull()
    }
    expect(look("base")).toMatchObject({ lift: 0, scale: 1, dim: 0 })
  })

  it("lights a card that can be chosen softly, brighter under the pointer, brightest while pressed", () => {
    expect(look("interactive").bloom).toBeGreaterThan(0)
    expect(look("hover").bloom).toBeGreaterThan(look("interactive").bloom)
    expect(look("pressed").bloom).toBeGreaterThan(look("hover").bloom)
    expect(look("pressed").bloom).toBeLessThanOrEqual(1)
  })

  it("rests a card that can be chosen on the table, lifts it under the pointer and puts it back down when pressed", () => {
    expect(look("interactive").lift).toBe(0)
    expect(look("hover").lift).toBeGreaterThan(0)
    expect(look("hover").scale).toBe(1)
    expect(look("pressed").lift).toBe(0)
    expect(look("pressed").scale).toBeLessThan(1)
  })

  it("raises a picked card higher than a card under the pointer, and grows neither: a card that grows hides the ones beside it", () => {
    expect(look("selected").lift).toBeGreaterThan(look("hover").lift)
    expect(look("selected").scale).toBe(1)
  })

  it("darkens a disabled card and nothing else", () => {
    expect(look("disabled")).toMatchObject({ bloom: 0, lift: 0, scale: 1 })
    expect(look("disabled").dim).toBeGreaterThan(0)
    expect(look("interactive").dim).toBe(0)
  })

  it("colours each state that has a bloom from its own entry of the theme", () => {
    expect(look("interactive").theme).toBe("interactive")
    expect(look("hover").theme).toBe("hover")
    expect(look("pressed").theme).toBe("pressed")
    expect(look("selected").theme).toBe("selected")
  })

  it("reads the settings it is given, which the debug panel changes while the game runs", () => {
    expect(stateLook("hover", { ...CARD_STATE_SETTINGS, hoverLift: 0.5 }).lift).toBe(0.5)
  })

  it("has a knob for every setting", () => {
    expect(Object.keys(CARD_STATE_FIELDS).sort()).toEqual(Object.keys(CARD_STATE_SETTINGS).sort())
  })
})

describe("which side of a card its bloom lies on", () => {
  it("is behind a card lying face up, seen from above", () => {
    expect(haloSide({ x: 0, y: 1, z: 0 }, { x: 0, y: 8, z: 6 })).toBe("back")
  })

  it("is in front of a card lying face down, so the light still reaches out round a pile", () => {
    expect(haloSide({ x: 0, y: -1, z: 0 }, { x: 0, y: 8, z: 6 })).toBe("front")
  })

  it("is behind a card that stands up to the camera, and in front of one that turns its back on it", () => {
    expect(haloSide({ x: 0, y: 0.6, z: 0.8 }, { x: 0, y: 3, z: 8 })).toBe("back")
    expect(haloSide({ x: 0, y: -0.6, z: -0.8 }, { x: 0, y: 3, z: 8 })).toBe("front")
  })

  it("does not care how far the card is turned about the vertical", () => {
    const yaw = Math.PI * 0.75
    expect(haloSide({ x: 0, y: 1, z: 0 }, { x: Math.sin(yaw) * 5, y: 8, z: Math.cos(yaw) * 5 })).toBe("back")
  })
})

describe("how far a card rises under the pointer", () => {
  it("is the share of its height that the hover lift says", () => {
    expect(cardRise({ height: 2 })).toBeCloseTo(CARD_STATE_SETTINGS.hoverLift * 2)
  })

  it("grows with the scale the card lies at, as the card does", () => {
    expect(cardRise({ height: 2 }, 1.5)).toBeCloseTo(1.5 * cardRise({ height: 2 }))
  })

  it("follows the settings it is given: a debug panel that tunes the lift tunes what names the card too", () => {
    expect(cardRise({ height: 2 }, 1, { ...CARD_STATE_SETTINGS, hoverLift: 0.3 })).toBeCloseTo(0.6)
  })
})

describe("a card at rest", () => {
  it("has no bloom, no lift, no growth and no dark, and is still", () => {
    expect(atRest(AT_REST)).toBe(true)
    expect(atRest({ ...AT_REST, lift: 0.00001 })).toBe(true)
  })

  it("is not, while what a state put on it is still there: a card that loses its state while it stands raised under the pointer, picked or dark settles back first", () => {
    const hover = stateLook("hover")
    expect(atRest({ ...AT_REST, lift: hover.lift, scale: hover.scale })).toBe(false)
    expect(atRest({ ...AT_REST, lift: stateLook("selected").lift })).toBe(false)
    expect(atRest({ ...AT_REST, dim: stateLook("disabled").dim })).toBe(false)
    expect(atRest({ ...AT_REST, bloom: stateLook("interactive").bloom })).toBe(false)
    // passing through its place at speed is not resting there
    expect(atRest({ ...AT_REST, liftSpeed: 0.5 })).toBe(false)
  })
})

describe("missFlare", () => {
  const S = { missFlare: 2, missFlareSeconds: 1 }

  it("is nothing before a press that chose nothing, and once its time is over", () => {
    expect(missFlare(Number.POSITIVE_INFINITY, S)).toBe(0)
    expect(missFlare(-0.1, S)).toBe(0)
    expect(missFlare(1, S)).toBe(0)
    expect(missFlare(5, S)).toBe(0)
  })

  it("swells once: it rises to its strength half way and falls back", () => {
    expect(missFlare(0.5, S)).toBeCloseTo(2)
    expect(missFlare(0.25, S)).toBeCloseTo(missFlare(0.75, S))
    expect(missFlare(0.1, S)).toBeLessThan(missFlare(0.4, S))
  })

  it("takes the kit's knobs when a game's look leaves them out", () => {
    expect(missFlare(CARD_STATE_SETTINGS.missFlareSeconds / 2, {})).toBeCloseTo(CARD_STATE_SETTINGS.missFlare)
  })
})

describe("a card that is ready", () => {
  it("can be pressed and lies as a card at rest, with no light", () => {
    expect(isPressable("ready")).toBe(true)
    expect(stateLook("ready")).toEqual(stateLook("base"))
  })
})
