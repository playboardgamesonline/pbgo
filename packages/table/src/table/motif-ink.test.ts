import { describe, expect, it } from "vitest"
import { boxBlur, motifInk } from "./motif-ink"

const picture = (pixels: [number, number, number, number][]) => new Uint8ClampedArray(pixels.flat())

describe("the ink of a motif", () => {
  it("reads gold lines over a cool ground, and nothing of the ground", () => {
    const ink = motifInk(picture([[220, 170, 60, 255], [16, 34, 34, 255]]), 2, 1, "gold")
    expect(ink[0]).toBe(1)
    expect(ink[1]).toBe(0)
  })

  it("reads the light parts, or the dark ones, between its levels", () => {
    const rgba = picture([[200, 200, 200, 255], [40, 40, 40, 255], [110, 110, 110, 255]])
    const light = motifInk(rgba, 3, 1, "light", [60, 160])
    expect([light[0], light[1]]).toEqual([1, 0])
    expect(light[2]).toBeCloseTo(0.5, 1)
    const dark = motifInk(rgba, 3, 1, "dark", [60, 160])
    expect([dark[0], dark[1]]).toEqual([0, 1])
  })

  it("lays no ink where the picture is transparent", () => {
    expect(motifInk(picture([[255, 255, 255, 0]]), 1, 1, "light")[0]).toBe(0)
  })

  it("reads a fine light line out of a flat ground as an edge, and the flat ground as none", () => {
    const pixels: [number, number, number, number][] = Array.from({ length: 81 }, (_, i) => (i % 9 === 4 ? [200, 200, 200, 255] : [100, 100, 100, 255]))
    const ink = motifInk(picture(pixels), 9, 9, "edges")
    expect(ink[4 * 9 + 4]).toBe(1)
    expect(ink[4 * 9 + 0]).toBe(0)
  })

  it("blurs a flat field into itself", () => {
    const field = new Float32Array(25).fill(3)
    expect([...boxBlur(field, 5, 5, 2)].every((value) => Math.abs(value - 3) < 1e-6)).toBe(true)
  })
})
