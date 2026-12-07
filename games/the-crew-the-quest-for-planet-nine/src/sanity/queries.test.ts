import { describe, expect, it } from "vitest"
import { WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY } from "./queries"

describe("the catalog query", () => {
  it("asks Sanity for every word of the board, so that a word added to the list is fetched", () => {
    const texts = CATALOG_QUERY.match(/"texts": \*\[_id == "texts"\]\[0\]\{([^}]*)\}/)?.[1] ?? ""
    const asked = texts.split(",").map((name) => name.trim()).filter(Boolean)
    expect(asked.sort()).toEqual([...WORD_FIELDS].sort())
  })

  it("asks for what the board draws: the backs and the radio token, each color with its name, its colour and its pictogram, and the face of each card and token by the keys of the engine", () => {
    expect(CATALOG_QUERY).toContain('*[_id == "game"][0]{ cardBack, taskCardBack, radioTokenGreen, radioTokenRed }')
    expect(CATALOG_QUERY).toContain('*[_type == "color"]{ key, name, color, pictogram }')
    expect(CATALOG_QUERY).toContain('*[_type == "colorCard"]{ color, value, image }')
    expect(CATALOG_QUERY).toContain('*[_type == "rocketCard"]{ value, color, image }')
    expect(CATALOG_QUERY).toContain('*[_type == "taskCard"]{ color, value, image }')
    expect(CATALOG_QUERY).toContain('*[_type == "taskToken"]{ key, image }')
    expect(CATALOG_QUERY).not.toMatch(/drafts\.|mat|reminderCard|distressToken|commanderToken/)
  })
})
