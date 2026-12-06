import { engineTextKeys, GAME } from "@flip-7-vengeance/engine"
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@pbgo/core/lib/i18n"
import { missingTexts } from "@pbgo/core/lib/missing"
import { describe, expect, it } from "vitest"
import { ERROR_CODES, NAME } from "../../src/lib/site.ts"
import { seedDocs } from "../data/test-fixtures.ts"

// What the gamemaster's Launch list reads of the seed, with the platform's own `missingTexts`: the texts a game needs before it goes live (go-live, GAM-81), as Trio's and dnup's launch tests read theirs.
// This folder has its own tsconfig, as `engine.test.ts` explains: the engine loads `@pbgo/engine-kit`, which the seed's own program cannot.

type Localized = Partial<Record<string, string>>
/** The value of a text in each language of the platform, as the Copy page reads it: what is written, trimmed, or nothing */
const stored = (text: Localized | undefined) => Object.fromEntries(LOCALES.map((language) => [language, text?.[language]?.trim() || null])) as Record<Locale, string | null>

const docOf = (id: string) => seedDocs().find((doc) => doc._id === id)!

describe("the Launch list of the gamemaster", () => {
  const texts = docOf("texts")
  const settings = docOf("settings")
  /** The description in each language, as the settings of the game read it: what is written, or nothing */
  const descriptions = () => Object.fromEntries(Object.entries(stored(settings.descriptionI18n as Localized)).map(([language, text]) => [language, text ?? ""])) as Record<Locale, string>

  it("reads no text of the game missing in any language once the seed is in Sanity: the words the engine asks for, the messages of its own codes, the victory phrases and the description", () => {
    const engineTexts = new Map((texts.engineTexts as { key: string; text: Localized }[]).map((item) => [item.key, item.text]))
    const errors = new Map((texts.errorMessages as { code: string; message: Localized }[]).map((item) => [item.code, item.message]))
    const phrases = texts.victoryPhrases as Record<string, unknown>
    const copy = {
      entries: [
        ...engineTextKeys(GAME).required.map((key) => ({ label: key, required: true, values: stored(engineTexts.get(key)) })),
        ...ERROR_CODES.map((code) => ({ label: code, required: true, values: stored(errors.get(code)) })),
      ],
      victoryPhrases: { values: Object.fromEntries(LOCALES.map((language) => [language, Array.isArray(phrases[language]) && phrases[language].length > 0 ? (phrases[language] as string[]) : null])) as Record<Locale, string[] | null> },
    }
    expect(missingTexts(copy, descriptions())).toEqual([])
    expect(copy.entries.length).toBeGreaterThan(0)
    // Every language has its own victory phrases: none of them falls back on the English
    for (const language of LOCALES) expect(copy.victoryPhrases.values[language], language).not.toBeNull()
  })

  it("has the title and the description it asks for: the binding's name, which the settings read while Sanity holds no title, and a description of 80 characters at least in English, the language every other one falls back on", () => {
    expect(settings).not.toHaveProperty("title")
    expect(NAME.trim()).not.toBe("")
    expect(descriptions()[DEFAULT_LOCALE].length).toBeGreaterThanOrEqual(80)
  })
})
