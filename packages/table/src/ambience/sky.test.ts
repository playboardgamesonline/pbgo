import { describe, expect, it } from "vitest"
import { SKY_SIZE, skyPlate } from "./sky"

describe("the sky in the cloth", () => {
  const plate = skyPlate()
  const at = (x: number, y: number, channel: number) => plate[(y * SKY_SIZE + x) * 4 + channel]!

  it("goes from dark to bright in its two clouds, which differ", () => {
    for (const channel of [0, 1]) {
      const values = Array.from({ length: SKY_SIZE * SKY_SIZE }, (_, i) => plate[i * 4 + channel]!)
      expect([Math.min(...values.slice(0, 1e5)), Math.max(...values.slice(0, 1e5))]).toEqual([0, 255])
    }
    expect(at(10, 10, 0)).not.toBe(at(10, 10, 1))
  })

  it("closes on itself, with no seam", () => {
    for (let i = 0; i < SKY_SIZE; i++)
      for (const channel of [0, 1]) {
        expect(Math.abs(at(0, i, channel) - at(SKY_SIZE - 1, i, channel))).toBeLessThan(24)
        expect(Math.abs(at(i, 0, channel) - at(i, SKY_SIZE - 1, channel))).toBeLessThan(24)
      }
  })
})
