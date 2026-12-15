import { describe, expect, it } from "vitest"
import { cardLabel, cardOrder } from "./discard-peek"

describe("the window over the discard pile", () => {
  it("names a number by its figure, a modifier by its sign and a special or an action by its name", () => {
    expect([cardLabel("number-7", {}), cardLabel("minus-4", {}), cardLabel("divide-2", {}), cardLabel("lucky-13", { "lucky-13": "Lucky 13" })]).toEqual(["7", "−4", "÷2", "Lucky 13"])
  })

  it("sorts the numbers from 0 up with each special after its number, then the modifiers, then the actions", () => {
    const keys = ["divide-2", "minus-2", "lucky-13", "number-13", "number-7", "unlucky-7", "zero"]
    expect([...keys].sort((a, b) => cardOrder(a) - cardOrder(b))).toEqual(["zero", "number-7", "unlucky-7", "number-13", "lucky-13", "minus-2", "divide-2"])
  })
})
