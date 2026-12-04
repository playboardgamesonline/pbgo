import { engineTextKeys, GAME } from "@timebomb/engine"
import { LOCALES, type Locale } from "@pbgo/core/lib/i18n"
import { missingTexts } from "@pbgo/core/lib/missing"
import { describe, expect, it } from "vitest"
import { ERROR_CODES } from "../../src/lib/site.ts"
import { seedDocs } from "../data/test-fixtures.ts"

// This folder has its own tsconfig, as `engine.test.ts` explains: the engine loads `@pbgo/engine-kit`, which the seed's own program cannot.

type Localized = Partial<Record<string, string>>
/** The value of a text in each language of the platform, as the Copy page reads it: what is written, trimmed, or nothing */
const stored = (text: Localized | undefined) => Object.fromEntries(LOCALES.map((language) => [language, text?.[language]?.trim() || null])) as Record<Locale, string | null>

describe("the Launch list of the gamemaster", () => {
  const doc = (id: string) => seedDocs().find((candidate) => candidate._id === id)!

  it("reads no text of the game missing once the seed is in Sanity: the victory phrases and the description, and no word the engine or the binding asks for, since they ask for none", () => {
    const texts = doc("texts")
    const engineTexts = new Map(((texts.engineTexts as { key: string; text: Localized }[] | undefined) ?? []).map((item) => [item.key, item.text]))
    const errors = new Map(((texts.errorMessages as { code: string; message: Localized }[] | undefined) ?? []).map((item) => [item.code, item.message]))
    const phrases = texts.victoryPhrases as Record<string, unknown>
    const copy = {
      // the required texts of the Copy page: the engine's words and the messages of the game's own error codes, none for TimeBomb (`engine.test.ts`)
      entries: [
        ...engineTextKeys(GAME).required.map((key) => ({ label: key, required: true, values: stored(engineTexts.get(key)) })),
        ...ERROR_CODES.map((code) => ({ label: code, required: true, values: stored(errors.get(code)) })),
      ],
      victoryPhrases: { values: Object.fromEntries(LOCALES.map((language) => [language, Array.isArray(phrases[language]) && phrases[language].length > 0 ? (phrases[language] as string[]) : null])) as Record<Locale, string[] | null> },
    }
    const described = stored(doc("settings").descriptionI18n as Localized)
    const descriptions = Object.fromEntries(LOCALES.map((language) => [language, described[language] ?? ""])) as Record<Locale, string>
    expect(copy.entries).toEqual([])
    // Spanish and German have no phrase of their own: nothing reads missing there, since a language with no text of its own reads English
    expect(missingTexts(copy, descriptions)).toEqual([])
  })

  it("would read the victory phrases and the description missing without the seed's: the check bites", () => {
    const none = Object.fromEntries(LOCALES.map((language) => [language, null])) as Record<Locale, null>
    const empty = Object.fromEntries(LOCALES.map((language) => [language, ""])) as Record<Locale, string>
    expect(missingTexts({ entries: [], victoryPhrases: { values: none } }, empty)).toEqual([`Victory phrases (${LOCALES.join(", ")})`, `Description (${LOCALES.join(", ")})`])
  })
})
