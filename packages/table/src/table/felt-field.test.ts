import { describe, expect, it } from "vitest"
import { feltField, feltRelief } from "./felt-field"

describe("the felt of a table", () => {
  it("is the same for the same seed and another for another", () => {
    expect(feltField(64, 7)).toEqual(feltField(64, 7))
    expect(feltField(64, 7)).not.toEqual(feltField(64, 8))
  })

  it("stays between -1 and 1 and uses both sides of the range", () => {
    const field = feltField(128, 7)
    let low = 0
    let high = 0
    for (const value of field) {
      expect(value).toBeGreaterThanOrEqual(-1)
      expect(value).toBeLessThanOrEqual(1)
      low = Math.min(low, value)
      high = Math.max(high, value)
    }
    expect(low).toBeLessThan(-0.4)
    expect(high).toBeGreaterThan(0.4)
  })

  it("repeats with no seam: the last column is as close to the first as any column is to the next", () => {
    const size = 128
    const field = feltField(size, 7)
    const step = (a: number, b: number) => {
      let sum = 0
      for (let y = 0; y < size; y++) sum += Math.abs(field[y * size + a]! - field[y * size + b]!)
      return sum / size
    }
    let inside = 0
    for (let x = 0; x < size - 1; x++) inside += step(x, x + 1)
    inside /= size - 1
    expect(step(size - 1, 0)).toBeLessThan(inside * 1.5)
  })

  it("lays more fibres on a denser cloth", () => {
    const sum = (field: Float32Array) => field.reduce((total, value) => total + value, 0)
    expect(sum(feltRelief(64, 7, { density: 2 }))).toBeGreaterThan(sum(feltRelief(64, 7, { density: 1 })) * 1.5)
  })
})
