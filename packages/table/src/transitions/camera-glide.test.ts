import { describe, expect, it } from "vitest"
import type { CameraSettings } from "../table/camera"
import { glideCamera, turnTo } from "./camera-glide"
import { winnersFocus } from "./winners-focus"

const BASE: CameraSettings = { tilt: 40, yaw: 0, distance: 20, fov: 30, targetX: 0, targetZ: 1 }

describe("the camera of the end of a game", () => {
  it("goes to the side it is given, a little closer", () => {
    const camera = { ...BASE }
    glideCamera(camera, BASE, { x: 0, z: -6, yaw: Math.PI }, 1, 0.7)
    expect(camera).toEqual({ ...BASE, yaw: 180, targetX: 0, targetZ: -6, distance: 14 })
    glideCamera(camera, BASE, { x: 0, z: -6, yaw: Math.PI }, 0, 0.7)
    expect(camera).toEqual(BASE)
  })

  it("does not turn for the side it is on, and takes the shortest way round to the others", () => {
    expect(turnTo(BASE, { yaw: 0 })).toBe(0)
    expect(turnTo(BASE, { yaw: Math.PI / 2 })).toBeCloseTo(90)
    expect(turnTo(BASE, { yaw: (3 * Math.PI) / 2 })).toBeCloseTo(-90)
    expect(turnTo(BASE, { yaw: -Math.PI / 2 })).toBeCloseTo(-90)
    expect(turnTo({ yaw: 90 }, { yaw: -Math.PI / 2 })).toBeCloseTo(180)
  })
})

describe("winnersFocus", () => {
  it("is the place of the winner, seen from the middle of the table", () => {
    expect(winnersFocus([{ x: 4, z: 1, yaw: 1 }])).toEqual({ x: 4, z: 1, yaw: expect.closeTo(1 - Math.PI) })
  })

  it("does not turn to the player across the table, nor to the viewer, and turns to a neighbour", () => {
    expect(turnTo(BASE, winnersFocus([{ x: 0, z: -6, yaw: Math.PI }])!)).toBeCloseTo(0)
    expect(winnersFocus([{ x: 0, z: 6, yaw: 0 }])).toEqual({ x: 0, z: 6, yaw: 0 })
    expect(turnTo({ yaw: 90 }, winnersFocus([{ x: 6, z: 0, yaw: Math.PI / 2 }], { side: Math.PI / 2 })!)).toBeCloseTo(0)
    expect(turnTo(BASE, winnersFocus([{ x: 6, z: 0, yaw: Math.PI / 2 }])!)).toBeCloseTo(-90)
  })

  it("is between two winners who sit together, and nowhere when they sit apart or nobody won", () => {
    const together = winnersFocus([{ x: 2, z: 5, yaw: 0.4 }, { x: -2, z: 5, yaw: -0.4 }], { together: 6 })
    expect(together).toEqual({ x: 0, z: 5, yaw: 0 })
    expect(winnersFocus([{ x: 6, z: 0, yaw: 1.5 }, { x: -6, z: 0, yaw: -1.5 }], { together: 6 })).toBeNull()
    // across from each other at a small table: neither side is the one to turn to
    expect(winnersFocus([{ x: 0, z: 2, yaw: 0 }, { x: 0, z: -2, yaw: Math.PI }], { together: 6 })).toBeNull()
    expect(winnersFocus([])).toBeNull()
  })
})
