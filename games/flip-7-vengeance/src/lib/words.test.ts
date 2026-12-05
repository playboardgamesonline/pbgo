import { describe, expect, it } from "vitest"
import { fill, WORD_FIELDS } from "./words"

describe("the words of the board", () => {
  it("name each field of the Board tab once", () => {
    expect(new Set(WORD_FIELDS).size).toBe(WORD_FIELDS.length)
  })

  it("fill their placeholders with names, cards and numbers", () => {
    expect(fill("gives {card} to {target}", { card: "−4", target: "Sam" })).toBe("gives −4 to Sam")
    expect(fill("stays at {points}", { points: 21 })).toBe("stays at 21")
    expect(fill("swaps {card} and {other} between {target} and {player}", { card: "3", other: "−2", target: "Sam", player: "Cleo" })).toBe("swaps 3 and −2 between Sam and Cleo")
  })

  it("fill a placeholder as many times as it stands, and leave one that has no value as it is written", () => {
    expect(fill("{card}, {card}", { card: "7" })).toBe("7, 7")
    expect(fill("gives {card} to {target}", { card: "Steal" })).toBe("gives Steal to {target}")
    expect(fill("ends the round")).toBe("ends the round")
  })
})
