import { describe, expect, it } from "vitest"
import { woodField } from "./wood-field"

describe("the wooden boards of a table", () => {
  it("is the same for the same seed and different for another", () => {
    expect(Array.from(woodField(64, 13))).toEqual(Array.from(woodField(64, 13)))
    expect(Array.from(woodField(64, 13))).not.toEqual(Array.from(woodField(64, 14)))
  })
  it("stays between -1 and 1", () => {
    for (const v of woodField(128, 13)) {
      expect(v).toBeGreaterThanOrEqual(-1)
      expect(v).toBeLessThanOrEqual(1)
    }
  })
  it("draws a dark seam between two planks and none inside a board", () => {
    const size = 1000
    const field = woodField(size, 13, { planks: 5 })
    const darkRow = (y: number) => Array.from(field.subarray(y * size, (y + 1) * size)).every((v) => v === -1)
    expect(darkRow(0)).toBe(true)
    expect(darkRow(200)).toBe(true)
    expect(darkRow(100)).toBe(false)
  })
  it("has no seam at all in one piece, inside it or where it repeats", () => {
    const size = 512
    const field = woodField(size, 13, { rings: 20, whole: true })
    const mean = (y: number) => field.subarray(y * size, (y + 1) * size).reduce((sum, v) => sum + v, 0) / size
    for (let y = 0; y < size; y++) expect(field.subarray(y * size, (y + 1) * size).every((v) => v === -1)).toBe(false)
    const steps = Array.from({ length: size - 1 }, (_, y) => Math.abs(mean(y + 1) - mean(y)))
    expect(Math.abs(mean(0) - mean(size - 1))).toBeLessThanOrEqual(Math.max(...steps))
  })
  it("repeats with no seam: the last row is a seam as the first is, so a plank never runs across the wrap", () => {
    const size = 1000
    const field = woodField(size, 13, { planks: 5 })
    expect(Array.from(field.subarray((size - 1) * size)).every((v) => v === -1)).toBe(true)
  })
})
