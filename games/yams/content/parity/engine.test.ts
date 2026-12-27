import { CATEGORIES, engineTextKeys, GAME } from "@yams/engine"
import { describe, expect, it } from "vitest"
import { BOARD_WORD_TITLES } from "../../apps/studio/schemaTypes/constants.ts"
import { ENGINE_TEXTS, ERROR_MESSAGES } from "../data/texts.ts"
import { ERROR_CODES } from "../../src/lib/site.ts"

// The Studio and the seed against the engine, read from the engine itself: the boxes of the sheet and the words it names by key. This folder has its own tsconfig: the engine is a dependency only Vitest reads here.
describe("the Studio and the seed against the engine", () => {
  it("name every box of the engine's sheet", () => {
    const names = BOARD_WORD_TITLES.map(([name]) => name)
    for (const category of CATEGORIES) expect(names).toContain(category)
  })

  it("write every word the engine names by key", () => {
    const { required, optional } = engineTextKeys(GAME)
    expect(ENGINE_TEXTS.map((text) => text.key).sort()).toEqual([...required, ...optional].sort())
  })

  it("word every error code of the binding", () => {
    expect(ERROR_MESSAGES.map((message) => message.code)).toEqual(ERROR_CODES)
  })
})
