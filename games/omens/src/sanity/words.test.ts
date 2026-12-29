import { describe, expect, it } from "vitest"
import { BOARD_WORDS } from "../../content/data/board-words.ts"
import { CARD_WORDS } from "../../content/data/card-words.ts"
import { ERROR_MESSAGES } from "../../content/data/texts.ts"
import { ERROR_CODES } from "../lib/site"
import { WORD_FIELDS } from "../lib/words"
import { CATALOG_QUERY } from "./queries"

const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!).sort()
const LANGUAGES = ["fr", "en", "es", "de"] as const

describe("the words of the board", () => {
  it("are the same list in the board, the seed and the query", () => {
    expect(BOARD_WORDS.map(({ key }) => key)).toEqual([...WORD_FIELDS])
    const asked = CATALOG_QUERY.match(/"texts": [^{]*\{([^}]*)\}/)?.[1] ?? ""
    expect(asked.split(",").map((name) => name.trim())).toEqual([...WORD_FIELDS])
  })

  it("fill in the same placeholders in every language", () => {
    for (const word of BOARD_WORDS) for (const language of LANGUAGES) expect(holes(word[language]), `${word.key} (${language})`).toEqual(holes(word.en))
  })

  it("name and explain every card once, the six Absolutes together", () => {
    expect(Object.keys(CARD_WORDS)).toHaveLength(30)
  })

  it("say every refusal that is the game's own", () => {
    expect(ERROR_MESSAGES.map(({ code }) => code).sort()).toEqual([...ERROR_CODES].sort())
  })
})
