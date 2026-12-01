import { describe, expect, it } from "vitest"
import { WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY } from "./queries"

describe("the catalog query", () => {
  it("asks Sanity for every word of the board, so that a word added to the list is fetched", () => {
    const texts = CATALOG_QUERY.match(/"texts": \*\[_id == "texts"\]\[0\]\{([^}]*)\}/)?.[1] ?? ""
    const asked = texts.split(",").map((name) => name.trim()).filter(Boolean)
    expect(asked.sort()).toEqual([...WORD_FIELDS].sort())
  })

  it("asks for what the board draws: the picture of each card by the id of its document, the names of the colours, the back and the mat", () => {
    expect(CATALOG_QUERY).toContain('*[_type == "card"]{ "key": _id, image }')
    expect(CATALOG_QUERY).toContain('*[_type == "color"]{ key, name }')
    expect(CATALOG_QUERY).toContain('*[_id == "game"][0]{ cardBack, mat }')
  })
})
