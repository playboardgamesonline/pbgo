import { baseLanguageOf, PLATFORM_LANGUAGES } from "@pbgo/accounts/language"
import { UI_TEXTS } from "@pbgo/studio-kit/constants"
import { ERROR_TRANSLATIONS, UI_TRANSLATIONS } from "@pbgo/studio-kit/translations"
import { describe, expect, it } from "vitest"
import { CORE_ERROR_MESSAGES } from "../api"
import type { GameBinding } from "../binding"
import { summaryOf } from "../game-over"
import { checkWords } from "../ready-curtain"
import { baseSkin } from "../skin"
import { wordsOf } from "../words"
import { inPlatformLanguage, isExtraLanguage, PLATFORM_WORDS } from "."

const variables = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
const english = UI_TRANSLATIONS.en
const KEYS = UI_TEXTS.map((t) => t.key)

describe("the platform's words on a game's screen, in every language of the platform", () => {
  it("has every label of the screen in each of the twelve languages (English (UK) reads English)", () => {
    const missing: string[] = []
    for (const { id } of PLATFORM_LANGUAGES) {
      const language = baseLanguageOf(id)
      const texts: Record<string, string> | undefined = isExtraLanguage(language) ? PLATFORM_WORDS[language].texts : UI_TRANSLATIONS[language as keyof typeof UI_TRANSLATIONS]
      if (!texts) missing.push(`${id}: no words at all`)
      else for (const key of KEYS) if (!texts[key]?.trim()) missing.push(`${id}: ${key}`)
    }
    expect(missing).toEqual([])
  })

  it("keeps the variables of each English label, so that nothing is left in braces or lost", () => {
    const off: string[] = []
    for (const [language, words] of Object.entries(PLATFORM_WORDS)) {
      for (const key of KEYS) if (variables(words.texts[key]).join() !== variables(english[key]).join()) off.push(`${language}: ${key}`)
      for (const [code, text] of Object.entries(words.errors)) if (variables(text).join() !== variables(CORE_ERROR_MESSAGES[code as keyof typeof CORE_ERROR_MESSAGES] ?? "").join()) off.push(`${language}: ${code}`)
    }
    expect(off).toEqual([])
  })

  it("translates the platform's error codes that the games' languages translate, and no code the platform does not have", () => {
    const translated = Object.keys(ERROR_TRANSLATIONS.fr).filter((code) => !["DEBUG_DISABLED", "INVALID_STATE"].includes(code))
    for (const [language, words] of Object.entries(PLATFORM_WORDS)) {
      expect(Object.keys(words.errors).sort(), language).toEqual(translated.sort())
      for (const code of Object.keys(words.errors)) expect(code in CORE_ERROR_MESSAGES, `${language}: ${code}`).toBe(true)
    }
  })
})

describe("inPlatformLanguage", () => {
  const skin = baseSkin({} as GameBinding, "en")

  it("leaves the skin as it is for a language the games have", () => {
    expect(inPlatformLanguage(skin, "en")).toBe(skin)
    expect(inPlatformLanguage(skin, "en-GB")).toBe(skin)
    expect(inPlatformLanguage(skin, "fr")).toBe(skin)
  })

  it("writes the platform's words and errors in the visitor's language, the game staying in English", () => {
    const zh = inPlatformLanguage({ ...skin, errors: { ...skin.errors, CARD_GONE: "This card is gone." } }, "zh")
    expect(zh.locale).toBe("en")
    expect(zh.language).toBe("zh")
    expect(zh.texts.readyAskButton).toBe("我在")
    expect(zh.errors.NOT_YOUR_TURN).toBe("还没轮到你。")
    expect(zh.errors.CARD_GONE).toBe("This card is gone.")
  })

  it("writes the start screen and the end screen in it, a place the way the language says it", () => {
    const results = { winners: ["a"], players: [{ playerId: "a", total: 9, rank: 1, detail: [] }, { playerId: "b", total: 4, rank: 2, detail: [] }, { playerId: "c", total: 2, rank: 3, detail: [] }] }
    const place = (language: Parameters<typeof inPlatformLanguage>[1]) => summaryOf(results, "b", wordsOf(inPlatformLanguage(skin, language))).title
    expect(place("zh")).toBe("第 2 名")
    expect(place("ja")).toBe("2位")
    expect(place("ru")).toBe("2-е место")
    expect(place("pt")).toBe("2º lugar")
    expect(checkWords("confirm", wordsOf(inPlatformLanguage(skin, "ko"))).button).toBe("여기 있어요")
  })
})
