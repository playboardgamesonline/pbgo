import { describe, expect, it } from "vitest"
import { drawnBoards } from "./board-lines"

describe("the drawn boards of a table", () => {
  const { tones, lines } = drawnBoards(17, { planks: 9, veins: 6 })
  it("is the same for the same seed and different for another", () => {
    expect(drawnBoards(17)).toEqual(drawnBoards(17))
    expect(drawnBoards(17)).not.toEqual(drawnBoards(18))
  })
  it("parts the planks with one seam each, which closes on itself where the mat repeats", () => {
    const seams = lines.filter((line) => line.kind === "seam")
    expect(tones).toHaveLength(9)
    expect(seams).toHaveLength(9)
    for (const { points } of seams) {
      const [first, last] = [points[0]!, points.at(-1)!]
      expect(last.x - first.x).toBe(1)
      expect(last.y).toBeCloseTo(first.y, 4)
      expect(last.half).toBeCloseTo(first.half, 4)
      for (const point of points) expect(point.half).toBeGreaterThan(0)
    }
  })
  it("tapers every vein to nothing and keeps it inside its plank", () => {
    const veins = lines.filter((line) => line.kind === "grain")
    expect(veins).toHaveLength(54)
    for (const { points } of veins) {
      expect(points[0]!.half).toBeCloseTo(0, 6)
      expect(points.at(-1)!.half).toBeCloseTo(0, 6)
      expect(new Set(points.map((point) => Math.floor(point.y * 9))).size).toBe(1)
    }
  })
  it("draws a knot in one plank out of three", () => {
    expect(lines.filter((line) => line.kind === "knot")).toHaveLength(3)
  })
})
