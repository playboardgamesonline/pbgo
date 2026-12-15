import { describe, expect, it } from "vitest"
import { peekRows } from "./discard-peek"

describe("peekRows", () => {
  it("counts the cards by name, in the order they first come, with the colour of the first", () => {
    expect(peekRows([{ label: "7" }, { label: "Freeze", color: "#00f" }, { label: "7" }])).toEqual([
      { label: "7", count: 2, color: null },
      { label: "Freeze", count: 1, color: "#00f" },
    ])
  })
})
