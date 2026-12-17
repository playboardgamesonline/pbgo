import { RATING_KEYS } from "@hanabi/engine"
import { describe, expect, it } from "vitest"
import { WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY } from "./queries"

describe("the catalog query", () => {
  it("asks Sanity for every word of the board and the words of the seven ratings, so that a word added to the list is fetched", () => {
    const texts = CATALOG_QUERY.match(/"texts": \*\[_id == "texts"\]\[0\]\{([^}]*)\}/)?.[1] ?? ""
    const asked = texts.split(",").map((name) => name.trim()).filter(Boolean)
    const ratings = RATING_KEYS.map((key) => `rating${key.charAt(0).toUpperCase()}${key.slice(1)}`)
    expect(asked.sort()).toEqual([...WORD_FIELDS, ...ratings].sort())
  })

  it("asks for the pictures of the table, every colour (the expansions' too), the faces of their cards and the bonus tiles", () => {
    expect(CATALOG_QUERY).toContain('*[_id == "game"][0]{ cardBack, mat, clueToken, mistakes, "holder": cardHolderModel.asset->url }')
    expect(CATALOG_QUERY).toContain('*[_type == "suit"]{ key, name, color, pictogram, firework }')
    expect(CATALOG_QUERY).toContain('*[_type == "card"]{ suit, rank, card }')
    expect(CATALOG_QUERY).toContain('*[_type == "bonusTile"]{ key, name, icon }')
  })
})
