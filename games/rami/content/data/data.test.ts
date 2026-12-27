import { readFileSync } from "node:fs"
import { join } from "node:path"
import { assertSeedId, LANGUAGE_IDS } from "@pbgo/content-kit"
import { describe, expect, it } from "vitest"
import { BOARD_WORD_TITLES } from "../../apps/studio/schemaTypes/constants.ts"
import { PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { CARD_LIST } from "./cards.ts"
import { BOARD_WORDS, ENGINE_TEXTS, ERROR_MESSAGES } from "./texts.ts"
import { seedDocs } from "./test-fixtures.ts"

const placeholders = (text: string) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!))].sort()

describe("the Rami seed", () => {
  it("writes to the project of the registry", () => {
    const registry = readFileSync(join(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
    const entry = registry.slice(registry.indexOf(`slug: "${SLUG}"`))
    expect(entry.slice(0, entry.indexOf("}"))).toContain(`sanityProjectId: "${PROJECT_ID}"`)
  })

  it("seeds 52 cards, each once, with ids a seed may write", () => {
    const cards = seedDocs().filter((doc) => doc._type === "card")
    expect(cards).toHaveLength(52)
    expect(new Set(cards.map((doc) => doc._id)).size).toBe(52)
    for (const doc of seedDocs()) assertSeedId(doc._id)
  })

  it("has an art slot for every face and for the back", () => {
    const names = ART_SLOTS.map((slot) => slot.name)
    for (const card of CARD_LIST) expect(names).toContain(card.id)
    expect(names).toContain("card-back")
    expect(names).toEqual(expect.arrayContaining(["card-joker-black", "card-joker-red"]))
  })

  it("writes every word in the four languages, with the same placeholders in each", () => {
    for (const word of [...BOARD_WORDS, ...ENGINE_TEXTS, ...ERROR_MESSAGES]) {
      const shape = placeholders(word.en)
      for (const language of LANGUAGE_IDS) {
        const text = (word as Record<string, string>)[language]
        expect(text, `${JSON.stringify(word).slice(0, 40)} ${language}`).toBeTruthy()
        expect(placeholders(text!)).toEqual(shape)
      }
    }
  })

  it("names in the Studio's title of each word the placeholders that its sentence fills in", () => {
    expect(BOARD_WORDS.map((word) => word.key)).toEqual(BOARD_WORD_TITLES.map(([name]) => name))
    for (const [name, title] of BOARD_WORD_TITLES) expect(placeholders(title), name).toEqual(placeholders(BOARD_WORDS.find((word) => word.key === name)!.en))
  })
})
