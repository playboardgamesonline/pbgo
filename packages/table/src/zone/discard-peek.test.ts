import { describe, expect, it } from "vitest"
import { peekRows } from "./discard-peek"

describe("peekRows", () => {
  it("counts the cards by name and sorts them in the game's order, the cards with no order last", () => {
    const rows = peekRows([{ label: "7", order: 7 }, { label: "Freeze", color: "#00f" }, { label: "0", order: 0, image: "/0.svg" }, { label: "7", order: 7 }])
    expect(rows.map((row) => [row.label, row.count])).toEqual([
      ["0", 1],
      ["7", 2],
      ["Freeze", 1],
    ])
    expect(rows[0]!.image).toBe("/0.svg")
    expect(rows[2]!.color).toBe("#00f")
  })
})
