import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { expect, it } from "vitest"
import { WORD_FIELDS } from "../../src/lib/words.ts"
import { BOARD_WORDS } from "./board-words.ts"
import { buildSeedDocs } from "./index.ts"

const LANGUAGES = ["en", "fr", "es", "de"] as const
const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort()

it("writes every word of the board, in the four languages, with the placeholders of the English", () => {
  expect(BOARD_WORDS.map(({ key }) => key)).toEqual([...WORD_FIELDS])
  const texts = buildSeedDocs().find(({ _id }) => _id === "texts")!
  for (const word of BOARD_WORDS) {
    expect(Object.keys(texts[word.key] as object).sort(), word.key).toEqual(["_type", "de", "en", "es", "fr"])
    for (const language of LANGUAGES) {
      expect(word[language], word.key).toMatch(/^\S(.*\S)?$/)
      expect(word[language], word.key).not.toContain("'")
      expect(placeholders(word[language]), `${word.key} (${language})`).toEqual(placeholders(word.en))
    }
  }
})

it("writes the words that the board reads, no more and no fewer", () => {
  const dir = join(import.meta.dirname, "../../src/components")
  const code = readdirSync(dir, { recursive: true }).map(String).filter((file) => /\.tsx?$/.test(file) && !file.includes(".test."))
  const read = new Set(code.flatMap((file) => [...readFileSync(join(dir, file), "utf8").matchAll(/\bwords\.(\w+)/g)].map((match) => match[1]!)))
  expect([...read].sort()).toEqual([...WORD_FIELDS].sort())
})
