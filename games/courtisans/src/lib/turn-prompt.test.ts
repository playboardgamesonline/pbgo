import { describe, expect, it } from "vitest"
import type { Vocabulary } from "./catalog"
import { turnPrompt } from "./turn-prompt"

const words = {
  promptMany: "Place one card in each: {zones}",
  promptOne: "Last card: {zone}",
  promptDomain: "your domain",
  promptTable: "the Queen's table",
  promptOpponent: "an opponent's domain",
  promptAnd: "and",
} as Vocabulary

describe("turnPrompt", () => {
  it("names the zones left, in a fixed order", () => {
    expect(turnPrompt(words, ["opponentDomain", "table", "domain"])).toBe("Place one card in each: your domain, the Queen's table and an opponent's domain")
    expect(turnPrompt(words, ["opponentDomain", "table"])).toBe("Place one card in each: the Queen's table and an opponent's domain")
  })
  it("says the last card alone, and nothing when the turn is done", () => {
    expect(turnPrompt(words, ["domain"])).toBe("Last card: your domain")
    expect(turnPrompt(words, [])).toBeNull()
  })
})
