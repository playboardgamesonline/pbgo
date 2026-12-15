import { describe, expect, it } from "vitest"
import { cardLabel } from "./discard-peek"

describe("the window over the discard pile", () => {
  it("names a number by its figure, a modifier by its sign and a special or an action by its name", () => {
    expect([cardLabel("number-7", {}), cardLabel("minus-4", {}), cardLabel("divide-2", {}), cardLabel("lucky-13", { "lucky-13": "Lucky 13" })]).toEqual(["7", "−4", "÷2", "Lucky 13"])
  })
})
