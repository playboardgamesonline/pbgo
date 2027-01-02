import { describe, expect, it } from "vitest"
import { countedTerm, isBggId, isWishKey, searchWords } from "./game-wishes"

describe("the words of a search", () => {
  it("are the same however they are typed", () => {
    expect(searchWords("  Dune   IMPERIUM ")).toBe("dune imperium")
    expect(Array.from(searchWords("é".repeat(80)))).toHaveLength(60)
  })
  it("are counted when they look for a game", () => {
    expect(countedTerm("7 Wonders")).toBe("7 wonders")
    expect(countedTerm("1830")).toBe("1830")
    expect(countedTerm("カタン")).toBe("カタン")
  })
  it("are not kept when they may say who somebody is", () => {
    for (const text of ["a", " ", "lia@example.test", "06 12 34 56 78", "+33 6-12-34-56", "https://example.test/x", null, 12]) expect(countedTerm(text)).toBeNull()
  })
})

describe("what a press sends", () => {
  it("is an id of BoardGameGeek and a key of the device", () => {
    expect([316554, 0, -1, 1.5, "316554", 2 ** 40].map(isBggId)).toEqual([true, false, false, false, false, false])
    expect(isWishKey("3f0c8e0e-8a40-4f0f-9d5a-0d7a1f1d2c3b")).toBe(true)
    expect(isWishKey("me")).toBe(false)
  })
})
