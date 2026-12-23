import { describe, expect, it } from "vitest"
import { AMBIENCES, MOTES_MOST } from "./settings"
import { TABLE_LOOKS, tableLight } from "./table-lights"

describe("the light of each game's table", () => {
  it("is its place with its own settings over it", () => {
    expect(tableLight("odin")).toEqual({ ...AMBIENCES.hearth, strength: TABLE_LOOKS.odin.strength, shade: TABLE_LOOKS.odin.shade, x: TABLE_LOOKS.odin.x, z: TABLE_LOOKS.odin.z, count: TABLE_LOOKS.odin.count })
  })
  it("never asks for more motes than a table has", () => {
    for (const slug of Object.keys(TABLE_LOOKS) as (keyof typeof TABLE_LOOKS)[]) expect(tableLight(slug).count).toBeLessThanOrEqual(MOTES_MOST)
  })
})
