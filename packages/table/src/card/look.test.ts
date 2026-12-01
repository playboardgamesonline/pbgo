import { describe, expect, it } from "vitest"
import { overStates, springStep } from "./look"
import { CARD_STATE_SETTINGS } from "./states"

describe("the look of a game's cards", () => {
  it("reads the game's knobs where it gives them, and the table's live where it does not", () => {
    const states = overStates({ hoverLift: 0.3 })
    expect(states.hoverLift).toBe(0.3)
    const before = CARD_STATE_SETTINGS.selectedLift
    CARD_STATE_SETTINGS.selectedLift = 0.42
    expect(states.selectedLift).toBe(0.42)
    CARD_STATE_SETTINGS.selectedLift = before
  })

  it("springs a lift to its goal: past it with a bounce, never past it without, and settled in a few times its settle", () => {
    const run = (bounce: number) => {
      let state = { value: 0, velocity: 0 }
      let most = 0
      for (let frame = 0; frame < 120; frame++) {
        state = springStep(state.value, state.velocity, 1, 0.2, bounce, 1 / 60)
        most = Math.max(most, state.value)
      }
      return { last: state.value, most }
    }
    const bouncy = run(0.4)
    expect(bouncy.most).toBeGreaterThan(1.02)
    expect(bouncy.last).toBeCloseTo(1, 2)
    const flat = run(0.05)
    expect(flat.most).toBeLessThan(1.01)
    expect(flat.last).toBeCloseTo(1, 2)
  })
})

describe("the spring at a slow frame rate", () => {
  it("stays steady at ten frames a second and settles", () => {
    let state = { value: 0, velocity: 0 }
    for (let frame = 0; frame < 30; frame++) state = springStep(state.value, state.velocity, 0.3, 0.18, 0.35, 0.1)
    expect(state.value).toBeCloseTo(0.3, 3)
  })
})
