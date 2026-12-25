import { describe, expect, it } from "vitest"
import { flakeAt, flakeCount } from "./snow"

describe("the falling snow", () => {
  it("is as thick on every window, up to a most", () => {
    expect(flakeCount(390, 844)).toBe(37)
    expect(flakeCount(1440, 900)).toBe(144)
    expect(flakeCount(3840, 2160)).toBe(220)
  })

  it("keeps every flake in the window or just out of it, whatever the time", () => {
    for (let index = 0; index < 220; index++) {
      for (const seconds of [0, 1, 60, 86_400]) {
        const { x, y } = flakeAt(index, seconds, 1440, 900)
        expect(x).toBeGreaterThan(-60)
        expect(x).toBeLessThan(1500)
        expect(y).toBeGreaterThan(-10)
        expect(y).toBeLessThan(910)
      }
    }
  })

  it("falls", () => {
    const start = flakeAt(3, 0, 1440, 9000)
    expect(flakeAt(3, 1, 1440, 9000).y).toBeGreaterThan(start.y)
  })
})
