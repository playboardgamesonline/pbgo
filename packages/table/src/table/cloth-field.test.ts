import { describe, expect, it } from "vitest"
import { velvetField, weaveField } from "./cloth-field"

describe("the cloths of the table", () => {
  it.each([
    ["velvet", (size: number) => velvetField(size, 3)],
    ["weave", (size: number) => weaveField(size, 3, 16)],
  ])("%s is the same for the same seed and stays in range", (_name, field) => {
    const [a, b] = [field(64), field(64)]
    expect(Array.from(a)).toEqual(Array.from(b))
    for (const value of a) {
      expect(value).toBeGreaterThanOrEqual(-1)
      expect(value).toBeLessThanOrEqual(1)
    }
  })

  it("a velvet has no grain: two pixels side by side are nearly alike", () => {
    const field = velvetField(128, 5)
    let most = 0
    for (let i = 0; i < 127; i++) most = Math.max(most, Math.abs(field[i + 1]! - field[i]!))
    expect(most).toBeLessThan(0.1)
  })

  it("a weave goes over and under: the threads of two cells side by side are not the same way up", () => {
    const size = 64
    const field = weaveField(size, 1, 8)
    const cell = size / 8
    const at = (x: number, y: number) => field[y * size + x]!
    // near the edge across a thread it is low, in the middle it is high: the thread on top runs the other way in the next cell
    expect(at(1, cell / 2)).toBeLessThan(at(cell / 2, cell / 2))
    expect(at(cell + cell / 2, 1)).toBeLessThan(at(cell + cell / 2, cell / 2))
  })
})
