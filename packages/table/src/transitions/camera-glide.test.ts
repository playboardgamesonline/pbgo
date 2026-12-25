import { describe, expect, it } from "vitest"
import type { CameraSettings } from "../table/camera"
import { glideCamera, turnTo } from "./camera-glide"
import { winnersFocus } from "./winners-focus"

const BASE: CameraSettings = { tilt: 40, yaw: 0, distance: 20, fov: 30, targetX: 0, targetZ: 1 }

describe("the camera of the end of a game", () => {
  it("comes to the side of the winner, so that what lies in front of them is read upright", () => {
    const camera = { ...BASE }
    glideCamera(camera, BASE, { x: 0, z: -6, yaw: Math.PI }, 1, 0.7)
    expect(camera).toEqual({ ...BASE, yaw: 180, targetX: 0, targetZ: -6, distance: 14 })
    glideCamera(camera, BASE, { x: 0, z: -6, yaw: Math.PI }, 0, 0.7)
    expect(camera).toEqual(BASE)
  })

  it("does not turn for the viewer, and takes the shortest way round for the others", () => {
    expect(turnTo(BASE, { yaw: 0 })).toBe(0)
    expect(turnTo(BASE, { yaw: Math.PI / 2 })).toBeCloseTo(90)
    expect(turnTo(BASE, { yaw: (3 * Math.PI) / 2 })).toBeCloseTo(-90)
    expect(turnTo(BASE, { yaw: -Math.PI / 2 })).toBeCloseTo(-90)
    expect(turnTo({ yaw: 90 }, { yaw: -Math.PI / 2 })).toBeCloseTo(180)
  })
})

describe("winnersFocus", () => {
  it("is the place and the side of the winner", () => {
    expect(winnersFocus([{ x: 4, z: 1, yaw: 1 }])).toEqual({ x: 4, z: 1, yaw: expect.closeTo(1) })
  })

  it("is between two winners who sit together, and nowhere when they sit apart or nobody won", () => {
    const together = winnersFocus([{ x: 2, z: 5, yaw: 0.4 }, { x: -2, z: 5, yaw: -0.4 }], 6)
    expect(together).toEqual({ x: 0, z: 5, yaw: expect.closeTo(0) })
    expect(winnersFocus([{ x: 6, z: 0, yaw: 1.5 }, { x: -6, z: 0, yaw: -1.5 }], 6)).toBeNull()
    expect(winnersFocus([])).toBeNull()
  })
})
