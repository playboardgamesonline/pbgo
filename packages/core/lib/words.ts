import type { UiTextKey } from "@pbgo/studio-kit/constants"
import type { Locale } from "./i18n"
import { DEFAULT_SKIN, fill, type Skin } from "./skin"

/**
 * The platform's words on a game's screen, in the visitor's language: `t` reads a label of the skin (`UI_TEXTS`, what the game's Sanity project or the platform's defaults say) with
 * its variables filled, `locale` is the language they are in. The pure functions that write a sentence (the end screen's lines, the start screen's words) take them, and
 * default to English, the language every text falls back on.
 */
export type Words = {
  t: (key: UiTextKey, params?: Record<string, string | number>) => string
  locale: Locale
  /** The language the platform's words are in: `locale`, or a language of the platform that the games lack (`zh`, `ru`…), which writes a place its own way */
  language: string
}

/** The words of a skin: what `useWords` gives a component. */
export const wordsOf = (skin: Pick<Skin, "texts" | "locale" | "language">): Words => ({
  t: (key, params) => fill(skin.texts[key], params),
  locale: skin.locale,
  language: skin.language ?? skin.locale,
})

/** The platform's words in English, the default of every function that writes a sentence. */
export const ENGLISH_WORDS: Words = wordsOf(DEFAULT_SKIN)

/** A place as a number of order in the language: "2nd", "2e" (1re for the first), "2.º", "2.", "2º", "2-е", and the number alone where the sentence carries the order ("第 2 名", "2位"). */
export function ordinalIn(n: number, language: string): string {
  switch (language) {
    case "fr":
      return n === 1 ? "1re" : `${n}e`
    case "es":
      return `${n}.º`
    case "de":
      return `${n}.`
    case "pt":
      return `${n}º`
    case "ru":
      return `${n}-е`
    case "zh":
    case "ja":
    case "ko":
    case "ar":
    case "hi":
    case "bn":
      return `${n}`
    default: {
      const tens = n % 100
      if (tens >= 11 && tens <= 13) return `${n}th`
      return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`
    }
  }
}

/** Names in a sentence: "Ann", "Ann and Bob", "Ann, Bob and Cy" (the "and" of the language). */
export function nameList(names: readonly string[], words: Words = ENGLISH_WORDS): string {
  if (names.length <= 1) return names[0] ?? ""
  return words.t("nameListLast", { names: names.slice(0, -1).join(", "), last: names.at(-1)! })
}
