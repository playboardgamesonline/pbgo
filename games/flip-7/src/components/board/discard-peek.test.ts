import { describe, expect, it } from "vitest"
import { cardLabel, peekCards } from "./discard-peek"

const NAMES = { freeze: "Freeze" }

describe("the window over the discard pile", () => {
  it("names a number by its figure, a modifier by its sign and an action by its name", () => {
    expect([cardLabel("number-7", NAMES), cardLabel("plus-4", NAMES), cardLabel("times-2", NAMES), cardLabel("freeze", NAMES)]).toEqual(["7", "+4", "×2", "Freeze"])
    expect(peekCards([{ id: 1, type: "number-3" }], NAMES)).toEqual([{ label: "3" }])
  })
})
