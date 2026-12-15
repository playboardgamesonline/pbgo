import { describe, expect, it } from "vitest"
import { cardLabel, cardOrder, peekCards } from "./discard-peek"

const NAMES = { freeze: "Freeze" }

describe("the window over the discard pile", () => {
  it("names a number by its figure, a modifier by its sign and an action by its name", () => {
    expect([cardLabel("number-7", NAMES), cardLabel("plus-4", NAMES), cardLabel("times-2", NAMES), cardLabel("freeze", NAMES)]).toEqual(["7", "+4", "×2", "Freeze"])
    expect(peekCards([{ id: 1, type: "number-3" }], NAMES, { "number-3": "/3.svg" })).toEqual([{ label: "3", image: "/3.svg", order: 3 }])
  })

  it("sorts the numbers from 0 up, then the modifiers, the ×2 after the +10, then the actions", () => {
    const keys = ["freeze", "times-2", "plus-10", "number-12", "plus-2", "number-0"]
    expect([...keys].sort((a, b) => cardOrder(a) - cardOrder(b))).toEqual(["number-0", "number-12", "plus-2", "plus-10", "times-2", "freeze"])
  })
})
