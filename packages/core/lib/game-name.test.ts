import { describe, expect, it } from "vitest"
import { gameNameIn, gameTitleIn } from "./game-name"

const omens = { name: "Omens", names: { fr: "Présages" } }

describe("the name of a game in a language", () => {
  it("is its own in a language that has one, else the English one", () => {
    expect(gameNameIn(omens, "fr")).toBe("Présages")
    expect(gameNameIn(omens, "en")).toBe("Omens")
    expect(gameNameIn(omens, "ja")).toBe("Omens")
    expect(gameNameIn({ name: "Skyjo" }, "fr")).toBe("Skyjo")
  })

  it("is the title of its screens when it has names, and the title of its Sanity project when it has none", () => {
    expect(gameTitleIn(omens, "Présages", "en")).toBe("Omens")
    expect(gameTitleIn(omens, "Présages", "fr")).toBe("Présages")
    expect(gameTitleIn({ name: "dnup" }, "dnup!", "fr")).toBe("dnup!")
  })
})
