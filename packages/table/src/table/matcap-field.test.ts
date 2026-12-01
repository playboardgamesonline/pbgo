import { describe, expect, it } from "vitest"
import { matcapPixels, normalPixels, reliefHeights } from "./matcap-field"

const PAINT = { color: "#80a0c0", shade: 0.5, sheen: 0, tightness: 4, light: { x: 0, y: 1, z: 1 } }
const pixel = (data: Uint8ClampedArray, size: number, x: number, y: number) => Array.from(data.slice((y * size + x) * 4, (y * size + x) * 4 + 4))

describe("matcapPixels", () => {
  it("is the colour where the light falls square and darker where the sphere turns away from it", () => {
    const size = 64
    const data = matcapPixels(size, PAINT)
    // The light comes from the top, toward the eye: the top of the sphere is lit, the bottom is in shade
    const top = pixel(data, size, 32, 14)
    const bottom = pixel(data, size, 32, 60)
    expect(top[0]!).toBeGreaterThan(bottom[0]!)
    expect(Math.max(...Array.from({ length: size * size }, (_, i) => data[i * 4 + 2]!))).toBeLessThanOrEqual(0xc0)
    expect(Math.min(...Array.from({ length: size * size }, (_, i) => data[i * 4 + 2]!))).toBeGreaterThanOrEqual(Math.floor(0xc0 * 0.5))
  })

  it("paints the corners past the circle as its edge, opaque", () => {
    const size = 32
    const data = matcapPixels(size, PAINT)
    expect(pixel(data, size, 0, 0)[3]).toBe(255)
    expect(pixel(data, size, 0, size - 1)[0]).toBeGreaterThan(0)
  })

  it("adds a sheen of white over the colour", () => {
    const flat = matcapPixels(16, PAINT)
    const shiny = matcapPixels(16, { ...PAINT, sheen: 0.3 })
    let more = 0
    for (let i = 0; i < flat.length; i += 4) if (shiny[i]! > flat[i]!) more++
    expect(more).toBeGreaterThan(0)
  })
})

describe("reliefHeights", () => {
  it("is the same for the same seed, between -1 and 1, reaching the range", () => {
    const a = reliefHeights(32, 3, 1)
    expect(Array.from(a)).toEqual(Array.from(reliefHeights(32, 3, 1)))
    expect(Array.from(a)).not.toEqual(Array.from(reliefHeights(32, 4, 1)))
    const most = Math.max(...Array.from(a, Math.abs))
    expect(most).toBeCloseTo(1, 5)
  })

  it("is smoother when softened", () => {
    const roughness = (h: Float32Array, size: number) => {
      let sum = 0
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) sum += Math.abs(h[y * size + x]! - h[y * size + ((x + 1) % size)]!)
      return sum
    }
    expect(roughness(reliefHeights(32, 5, 2), 32)).toBeLessThan(roughness(reliefHeights(32, 5, 0), 32))
  })
})

describe("normalPixels", () => {
  it("is flat (128, 128, 255) where the heights are flat", () => {
    const data = normalPixels(new Float32Array(16), 4, 3)
    expect(pixel(data, 4, 1, 2)).toEqual([128, 128, 255, 255])
  })

  it("leans away from the slope and wraps at the edges, so it repeats with no seam", () => {
    const size = 8
    // A ramp that goes up to the right, with its one drop at the seam
    const heights = new Float32Array(size * size).map((_, i) => (i % size) / size)
    const data = normalPixels(heights, size, 4)
    // Up to the right: the surface faces left
    expect(pixel(data, size, 3, 3)[0]!).toBeLessThan(128)
    // At the edge the slope is read across the seam, from the last column to the first
    expect(pixel(data, size, 0, 3)[0]!).toBeGreaterThan(128)
  })
})
