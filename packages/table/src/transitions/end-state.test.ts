import { describe, expect, it } from "vitest"
import { endStart, endStep } from "./end-state"

const seats = () => [{ x: 2, z: 3, yaw: 0 }]
const at = (over: boolean, won = true, motion = true, busy = false) => ({ over, won, motion, busy, winners: seats })

describe("endStep", () => {
  it("plays the end once, as a game seen live ends with winners", () => {
    const playing = endStart(false)
    expect(endStep(playing, at(false))).toBe(playing)
    const ended = endStep(playing, at(true))
    expect(ended).toEqual({ play: 1, winners: [{ x: 2, z: 3, yaw: 0 }], seenOver: false })
    expect(endStep(ended, at(true))).toBe(ended)
  })

  it("brings the camera back to the board's frame when a rematch starts on the same table, and plays the next end again", () => {
    const ended = endStep(endStart(false), at(true))
    const rematch = endStep(ended, at(false))
    expect(rematch).toEqual({ play: 0, winners: null, seenOver: false })
    expect(endStep(rematch, at(true)).winners).toEqual([{ x: 2, z: 3, yaw: 0 }])
  })

  it("shows a game already over as it is, and plays the end of the rematch that follows", () => {
    const opened = endStart(true)
    expect(endStep(opened, at(true))).toBe(opened)
    const rematch = endStep(opened, at(false))
    expect(rematch.seenOver).toBe(false)
    expect(endStep(rematch, at(true)).play).toBe(1)
  })

  it("moves nothing for a table that lost together or a visitor who asks for less motion", () => {
    expect(endStep(endStart(false), at(true, false)).winners).toBeNull()
    expect(endStep(endStart(false), at(true, true, false)).winners).toBeNull()
  })

  it("waits for the board to play its last move out before it shows who won", () => {
    const counting = endStep(endStart(false), at(true, true, true, true))
    expect(counting).toEqual({ play: 0, winners: null, seenOver: false })
    expect(endStep(counting, at(true)).play).toBe(1)
  })
})
