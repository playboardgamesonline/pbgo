import { describe, expect, it } from "vitest"
import type { Vocabulary } from "./catalog"
import { turnPrompt } from "./turn-prompt"

const words = {
  promptDomain: "your domain",
  promptTable: "the Queen's table",
  promptOpponent: "an opponent's domain",
} as Vocabulary

describe("turnPrompt", () => {
  it("names the zones left, in a fixed order", () => {
    expect(turnPrompt(words, ["opponentDomain", "table", "domain"])).toBe("Your domain · the Queen's table · an opponent's domain")
    expect(turnPrompt(words, ["opponentDomain", "table"])).toBe("The Queen's table · an opponent's domain")
  })
  it("says the last card alone, and nothing when the turn is done", () => {
    expect(turnPrompt(words, ["domain"])).toBe("Your domain")
    expect(turnPrompt(words, [])).toBeNull()
  })
})
