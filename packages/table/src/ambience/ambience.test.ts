import { describe, expect, it } from "vitest"
import { copyLight, copySize, type Cutout, layCutout } from "./cutout"
import { gobo, goboRepeats } from "./gobo"
import { AMBIENCE_FIELDS, AMBIENCE_LIGHTS, AMBIENCES, MOTES_MOST } from "./settings"
import { swayAt } from "./sway"

const SIZE = 128
/** The lights of the kit: the pattern of a `cutout` is the game's own */
const KIT_LIGHTS = AMBIENCE_LIGHTS.filter((light) => light !== "cutout")

describe("the plate the light passes through", () => {
  it("lets light through somewhere and stops it elsewhere, the same at each painting", () => {
    for (const light of KIT_LIGHTS) {
      const plate = gobo(light, SIZE)
      expect(plate).toHaveLength(SIZE * SIZE)
      expect(plate).toEqual(gobo(light, SIZE))
      if (light === "none") continue
      expect(Math.max(...plate)).toBeGreaterThan(200)
      expect(Math.min(...plate)).toBeLessThan(40)
    }
  })

  it("is dark all along its edge when it lies once on the table, so that no line shows where it ends", () => {
    for (const light of KIT_LIGHTS) {
      if (goboRepeats(light)) continue
      const plate = gobo(light, SIZE)
      for (let n = 0; n < SIZE; n++) for (const at of [n, (SIZE - 1) * SIZE + n, n * SIZE, n * SIZE + SIZE - 1]) expect(plate[at]).toBeLessThan(6)
    }
  })
})

describe("the pattern of a game as a plate", () => {
  const row: Cutout = { url: null, ink: "light", open: "ink", layout: { kind: "row", across: 2, tall: 0.5, gap: 0.2 } }
  const white = new Float32Array(32 * 64).fill(1)

  it("lets light through the pattern, or through what is around it", () => {
    const pixels = Uint8ClampedArray.from([255, 255, 255, 255, 0, 0, 0, 255])
    expect([...copyLight(pixels, 2, 1, row)]).toEqual([1, 0])
    expect([...copyLight(pixels, 2, 1, { ...row, open: "ground" })]).toEqual([0, 1])
    // a dark pane stops its share of the light
    expect(copyLight(pixels, 2, 1, { ...row, open: "ground", panes: 0.5 })[1]).toBeCloseTo(0.5)
  })

  it("keeps the shape of the picture, and its copies apart", () => {
    expect(copySize(row, 0.5, SIZE)).toEqual([32, 64])
    const plate = layCutout(white, 32, 64, row, SIZE)
    const middle = Array.from({ length: SIZE }, (_, i) => plate[(SIZE / 2) * SIZE + i]! > 128)
    expect(middle.filter((lit, i) => lit && !middle[i - 1])).toHaveLength(2)
    expect(middle.filter(Boolean)).toHaveLength(64)
  })

  it("is dark along its edge when it lies once, and has no seam when it repeats", () => {
    const hung = layCutout(white, 32, 64, { ...row, around: true }, SIZE)
    for (let n = 0; n < SIZE; n++) for (const at of [n, (SIZE - 1) * SIZE + n, n * SIZE, n * SIZE + SIZE - 1]) expect(hung[at]).toBeLessThan(6)
    expect(Math.max(...hung)).toBeGreaterThan(200)
    const tiled = layCutout(white, 32, 64, { ...row, layout: { kind: "tile", across: 2, rows: 2 } }, SIZE)
    expect(Math.min(...tiled)).toBe(255)
  })
})

describe("the movement of the light", () => {
  it("stays small and never goes dark, whatever the time", () => {
    for (const light of AMBIENCE_LIGHTS)
      for (let t = 0; t < 300; t += 0.7) {
        const { x, z, turn, bright } = swayAt(light, t, 1)
        expect(bright).toBeGreaterThan(0.7)
        expect(bright).toBeLessThan(1.3)
        expect(Math.abs(turn)).toBeLessThan(0.1)
        // water runs on and on over a plate that repeats
        if (light !== "water") expect(Math.hypot(x, z)).toBeLessThan(1.5)
      }
  })

  it("is still with no sway", () => {
    for (const light of AMBIENCE_LIGHTS) for (const value of Object.values({ ...swayAt(light, 12, 0), bright: 0 })) expect(Math.abs(value)).toBe(0)
  })
})

it("every place stands within the knobs of the lab", () => {
  for (const place of Object.values(AMBIENCES)) {
    expect(place.count).toBeLessThanOrEqual(MOTES_MOST)
    for (const [key, [, min, max]] of Object.entries(AMBIENCE_FIELDS)) {
      const value = place[key as keyof typeof AMBIENCE_FIELDS]
      expect(value).toBeGreaterThanOrEqual(min)
      expect(value).toBeLessThanOrEqual(max)
    }
  }
})
