import { describe, expect, it } from "vitest"
import { gobo, goboRepeats } from "./gobo"
import { AMBIENCE_FIELDS, AMBIENCE_LIGHTS, AMBIENCES, MOTES_MOST } from "./settings"
import { swayAt } from "./sway"

const SIZE = 128

describe("the plate the light passes through", () => {
  it("lets light through somewhere and stops it elsewhere, the same at each painting", () => {
    for (const light of AMBIENCE_LIGHTS) {
      const plate = gobo(light, SIZE)
      expect(plate).toHaveLength(SIZE * SIZE)
      expect(plate).toEqual(gobo(light, SIZE))
      if (light === "none") continue
      expect(Math.max(...plate)).toBeGreaterThan(200)
      expect(Math.min(...plate)).toBeLessThan(40)
    }
  })

  it("is dark all along its edge when it lies once on the table, so that no line shows where it ends", () => {
    for (const light of AMBIENCE_LIGHTS) {
      if (goboRepeats(light)) continue
      const plate = gobo(light, SIZE)
      for (let n = 0; n < SIZE; n++) for (const at of [n, (SIZE - 1) * SIZE + n, n * SIZE, n * SIZE + SIZE - 1]) expect(plate[at]).toBeLessThan(6)
    }
  })
})

describe("a plate out of focus", () => {
  it("keeps no detail, and is still dark all along its edge", () => {
    const steepest = (plate: Uint8Array) => Math.max(...plate.map((v, n) => (n % SIZE ? Math.abs(v - plate[n - 1]!) : 0)))
    for (const light of ["window", "nopal", "roses"] as const) {
      const soft = gobo(light, SIZE, 8)
      expect(steepest(soft)).toBeLessThan(steepest(gobo(light, SIZE)) / 2)
      for (let n = 0; n < SIZE; n++) for (const at of [n, (SIZE - 1) * SIZE + n, n * SIZE, n * SIZE + SIZE - 1]) expect(soft[at]).toBeLessThan(6)
    }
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
