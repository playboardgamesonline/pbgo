import { describe, expect, it } from "vitest"
import { AMBIENCES, MOTES_MOST } from "./settings"
import { HOUSE_LIGHT, lightOf, PLANT_LIGHTS, PLANT_SHADE, TABLE_LOOKS, tableLight } from "./table-lights"

describe("the light of each game's table", () => {
  it("is its place with its own settings over it", () => {
    expect(tableLight("odin")).toEqual({ ...AMBIENCES.hearth, strength: TABLE_LOOKS.odin.strength, shade: TABLE_LOOKS.odin.shade, x: TABLE_LOOKS.odin.x, z: TABLE_LOOKS.odin.z, count: TABLE_LOOKS.odin.count })
  })
  it("never asks for more motes than a table has", () => {
    for (const slug of Object.keys(TABLE_LOOKS) as (keyof typeof TABLE_LOOKS)[]) expect(tableLight(slug).count).toBeLessThanOrEqual(MOTES_MOST)
  })
  it("is the still lamp of the house for a table that has no world of its own yet", () => {
    expect(HOUSE_LIGHT.light).toBe(AMBIENCES.lamp.light)
    expect(HOUSE_LIGHT.count).toBeLessThanOrEqual(MOTES_MOST)
    expect(lightOf({ place: "lamp" })).toEqual(AMBIENCES.lamp)
  })
  it("keeps a plant large, soft and faint, whatever its game asks", () => {
    for (const place of Object.keys(AMBIENCES) as (keyof typeof AMBIENCES)[]) {
      if (!PLANT_LIGHTS.includes(AMBIENCES[place].light)) continue
      const light = lightOf({ place, size: 10, blur: 0, strength: 0.9, rays: 1 })
      expect(light).toMatchObject({ size: PLANT_SHADE.size, blur: PLANT_SHADE.blur, strength: PLANT_SHADE.strength, rays: PLANT_SHADE.rays })
      expect(lightOf({ place, size: 70, strength: 0.1 })).toMatchObject({ size: 70, strength: 0.1 })
    }
  })
  it("leaves the lights of the live games as they are listed", () => {
    for (const slug of Object.keys(TABLE_LOOKS) as (keyof typeof TABLE_LOOKS)[]) {
      const { place, ...own } = TABLE_LOOKS[slug]
      expect(tableLight(slug)).toEqual({ ...AMBIENCES[place], ...own })
    }
  })
})
