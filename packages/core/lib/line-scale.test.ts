import { describe, expect, it } from "vitest"
import { LINE_SCALE_MIN, lineScale } from "./line-scale"

describe("lineScale", () => {
  it("leaves a line that fits, and one that is not laid out yet", () => {
    expect(lineScale(200, 180)).toEqual({ scale: 1, wraps: false })
    expect(lineScale(0, 180)).toEqual({ scale: 1, wraps: false })
  })
  it("shrinks a longer one until it fits", () => {
    const { scale, wraps } = lineScale(200, 230)
    expect(wraps).toBe(false)
    expect(230 * scale).toBeLessThanOrEqual(200)
    expect(scale).toBeGreaterThan(LINE_SCALE_MIN)
  })
  it("wraps one that would be too small to read", () => {
    expect(lineScale(200, 400)).toEqual({ scale: 1, wraps: true })
  })
})
