import { HOTSPOT_HIT_Y } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { guessRowLift } from "./guess-row"
import { cardScaleOf } from "./layout"

describe("the row of a Guard's guess", () => {
  it("floats above the plane of the areas that choose a player, so that every medallion takes its own press", () => {
    for (const chairs of [2, 3, 4, 5, 6]) expect(guessRowLift(cardScaleOf(chairs)), `${chairs} chairs`).toBeGreaterThan(HOTSPOT_HIT_Y)
  })
})
