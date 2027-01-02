import { describe, expect, it } from "vitest"
import { sameSearch } from "./search-count"

describe("one search or two", () => {
  it("is one while the visitor goes on typing, or takes letters back", () => {
    expect(sameSearch("dune", "dune imperium")).toBe(true)
    expect(sameSearch("dune i", "dune")).toBe(true)
  })
  it("is two once the text is another one, or is cleared", () => {
    expect(sameSearch("dune", "azul")).toBe(false)
    expect(sameSearch("dune", "")).toBe(false)
  })
})
