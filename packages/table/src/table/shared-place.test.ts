import { describe, expect, it } from "vitest"
import { sharedPlace } from "./shared-place"

const at = (x: number, y: number, z = 0) => ({ x, y, z, scale: 0.8, up: true })

describe("where the cards of a round go", () => {
  it("is the pile that keeps most of them, from its lowest card to its highest", () => {
    expect(sharedPlace([undefined, at(2, 0.1), at(2.05, 0.3), at(2, 0.2)])).toEqual({ at: { x: 2, z: 0, scale: 0.8 }, over: 0.1, top: 0.3, up: true })
  })

  it("is nowhere when they go away, or to the hands of the players", () => {
    expect(sharedPlace([undefined, undefined, at(2, 0.1)])).toBeNull()
    expect(sharedPlace([at(-2, 1), at(0, 1), at(2, 1)])).toBeNull()
  })
})
