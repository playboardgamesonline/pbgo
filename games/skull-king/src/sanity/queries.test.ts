import { describe, expect, it } from "vitest"
import { WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY } from "./queries"

describe("the catalog query", () => {
  it("asks Sanity for every word of the board, so that a word added to the list is fetched", () => {
    const texts = CATALOG_QUERY.match(/"texts": \*\[_id == "texts"\]\[0\]\{([^}]*)\}/)?.[1] ?? ""
    const asked = texts.split(",").map((name) => name.trim()).filter(Boolean)
    expect(asked.sort()).toEqual([...WORD_FIELDS].sort())
  })

  it("asks for what the board draws: the back and the bid cards, the face of each suited card by its suit and number, of each special card by its key with its name and effect, and the suits with their names and pictograms", () => {
    expect(CATALOG_QUERY).toContain('*[_id == "game"][0]{ cardBack, bidCardLow, bidCardHigh, bidCardBack }')
    expect(CATALOG_QUERY).toContain('*[_type == "suitedCard"]{ suit, number, image }')
    expect(CATALOG_QUERY).toContain('*[_type == "specialCard"]{ key, name, effect, image }')
    expect(CATALOG_QUERY).toContain('*[_type == "suit"]{ key, name, pictogram }')
    expect(CATALOG_QUERY).not.toContain("advancedCard")
  })
})
