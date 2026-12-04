import { GAME, engineTextKeys } from "@dnup/engine"
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@pbgo/core/lib/i18n"
import { missingTexts } from "@pbgo/core/lib/missing"
import { describe, expect, it } from "vitest"
import { ERROR_CODES } from "../../src/lib/site.ts"
import { seedDocs } from "../data/test-fixtures.ts"

// What the gamemaster's Launch list reads of the seed, with the platform's own `missingTexts`: the texts a game needs before it goes live.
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

  it("reads no text of the game missing in any language once the seed is in Sanity: the score lines and the messages of its own codes that the engine and the binding ask for, the victory phrases and the description", () => {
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
    // Spanish and German have no victory phrase and no description of their own yet: nothing reads missing there, since a language with no text of its own reads English
    expect(missingTexts(copy, descriptions())).toEqual([])
    expect(copy.entries.length).toBeGreaterThan(0)
  })

  it("has the title and the description it asks for: a description of 80 characters at least in English, the language every other one falls back on", () => {
    expect(String(settings.title).trim()).not.toBe("")
    expect(descriptions()[DEFAULT_LOCALE].length).toBeGreaterThanOrEqual(80)
  })
})
