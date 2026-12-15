import { describe, expect, it } from "vitest"
import { unplayableState } from "./unplayable"

describe("the cards that cannot be played", () => {
  it("are greyed while the aid is on", () => {
    expect(unplayableState("disabled", true)).toBe("disabled")
  })
  it("look like the others when the player switched it off", () => {
    expect(unplayableState("disabled", false)).toBe("interactive")
  })
  it("leave every other state as it is", () => {
    for (const state of ["base", "interactive", "selected", "out"] as const) expect(unplayableState(state, false)).toBe(state)
  })
})
