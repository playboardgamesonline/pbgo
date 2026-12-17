import { describe, expect, it } from "vitest"
import { WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY } from "./queries"

describe("the catalog query", () => {
  it("asks Sanity for every word of the board, so that a word added to the list is fetched", () => {
    const texts = CATALOG_QUERY.match(/"texts": \*\[_id == "texts"\]\[0\]\{([^}]*)\}/)?.[1] ?? ""
    expect(texts.split(",").map((name) => name.trim()).filter(Boolean).sort()).toEqual([...WORD_FIELDS].sort())
  })

  it("asks for the pictures of the cards and of the missions by the id of their documents, which is the key of the engine", () => {
    expect(CATALOG_QUERY).toContain('*[_type == "card"]{ "key": _id, image }')
    expect(CATALOG_QUERY).toContain('*[_type == "mission"]{ "key": _id, name, effect, image }')
    expect(CATALOG_QUERY).toContain('*[_id == "game"][0]{ cardBack, missionBack }')
  })
})
