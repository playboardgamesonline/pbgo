import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { WORD_FIELDS } from "../../src/lib/words.ts"
import { seedDocs } from "./test-fixtures.ts"
import { BOARD_WORDS } from "./texts.ts"

const LANGUAGES = ["en", "fr", "es", "de"] as const

/** The `{placeholders}` of a text, once each. */
const placeholders = (text: string) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!))].sort()

// The words of the board are the fields of the "Board" tab of `texts` (`WORD_FIELDS`), one `localeString` each in the seed, in the four languages of the four rulebooks. The Studio side is kept equal in `apps/studio/board-words.test.ts`.
describe("the seed's words of the board", () => {
  it("are the fields of the Board tab, no more and no fewer, in order", () => {
    expect(BOARD_WORDS.map((word) => word.key)).toEqual([...WORD_FIELDS])
  })

  it("are written in the four languages of the game, from the four rulebooks: no gap, and a language names the same placeholders as the others", () => {
    for (const word of BOARD_WORDS) {
      for (const language of LANGUAGES) {
        expect(word[language].trim().length, `${word.key} (${language})`).toBeGreaterThan(0)
        expect(placeholders(word[language]), `${word.key} (${language})`).toEqual(placeholders(word.en))
      }
    }
  })

  it("only name what the board fills in: a round or a Play Area, a count, the values of a card, the names of players", () => {
    const known = ["count", "number", "player", "target", "value"]
    for (const word of BOARD_WORDS) for (const name of placeholders(word.en)) expect(known, `${word.key} {${name}}`).toContain(name)
  })

  it("say where each comes from: a page of the rulebook, its own words or words put together from them", () => {
    for (const word of BOARD_WORDS) {
      expect([1, 2], word.key).toContain(word.page)
      expect(["verbatim", "composed"], word.key).toContain(word.from)
    }
  })

  it("follow the typography of the other texts: trimmed, one line, one space at a time, the typographic apostrophe, no marker, no space that does not break", () => {
    for (const word of BOARD_WORDS) {
      for (const language of LANGUAGES) {
        const text = word[language]
        const where = `${word.key} (${language})`
        expect(text, where).toBe(text.trim())
        expect(text, where).not.toMatch(/ {2}|\t|[\r\n]|[  ]/)
        expect(text, where).not.toContain("'")
        expect(text, where).not.toMatch(/\bTODO\b|\b(tbd|fixme|lorem|ipsum|placeholder|xxx)\b|\?\?|<\/?[a-z]|https?:\/\//i)
        expect(text.length, where).toBeLessThanOrEqual(70)
      }
    }
  })

  it("are in the `texts` document under the name of their field, each a localeString with the four languages and nothing else", () => {
    const texts = seedDocs().find((doc) => doc._id === "texts")!
    for (const word of BOARD_WORDS) {
      const value = texts[word.key] as { _type: string } & Record<string, string>
      expect(value._type, word.key).toBe("localeString")
      expect(Object.keys(value).sort(), word.key).toEqual(["_type", "de", "en", "es", "fr"])
      for (const language of LANGUAGES) expect(value[language], `${word.key} (${language})`).toBe(word[language])
    }
  })
})

/** Every source file under `dir`, but the tests */
const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : []
  })

/** The words the board and its screen read: every `words.<name>` of the code that draws, announces or tells the history. */
const used = () => {
  const found = new Set<string>()
  const history = join(import.meta.dirname, "../../src/lib/history.ts")
  for (const file of [...sources(join(import.meta.dirname, "../../src/components")), ...(existsSync(history) ? [history] : [])]) {
    for (const match of readFileSync(file, "utf8").matchAll(/\bwords\.(\w+)/g)) found.add(match[1]!)
  }
  return found
}

// A word the board draws that the seed does not write reads `[missing: <key>]` on the table until somebody types it in the Studio: this is what stops it from shipping.
describe("the words the code reads", () => {
  it("are all fields of the Board tab", () => {
    for (const name of used()) expect([...WORD_FIELDS], `words.${name} is read but is no field`).toContain(name)
  })

  it("leave no word of the seed unread: a word nobody draws is dead", () => {
    const read = used()
    for (const field of WORD_FIELDS) expect(read, `${field} is declared and written but nothing reads it`).toContain(field)
  })
})
