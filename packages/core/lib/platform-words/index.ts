import type { PlatformLanguage } from "@pbgo/accounts/language"
import type { Skin } from "../skin"
import { ar } from "./ar"
import { bn } from "./bn"
import { hi } from "./hi"
import { ja } from "./ja"
import { ko } from "./ko"
import { pt } from "./pt"
import { ru } from "./ru"
import type { ExtraLanguage, PlatformWords } from "./types"
import { zh } from "./zh"

export type { ExtraLanguage, PlatformWords }

/** The platform's words on a game's screen in each language that the games lack (the four of the games are `UI_TRANSLATIONS` of the Studio kit). Server only: a page gets the skin they made. */
export const PLATFORM_WORDS: Record<ExtraLanguage, PlatformWords> = { zh, ja, ru, ar, bn, hi, pt, ko }

export const isExtraLanguage = (language: unknown): language is ExtraLanguage => typeof language === "string" && Object.hasOwn(PLATFORM_WORDS, language)

/**
 * A game's skin for a visitor who reads `language`: the same skin when the games have that language, else the skin in English (the game's own words: its cards, its
 * options, its victory lines) with the platform's words and error messages in `language`, which `language` records for the words that write a place (`ordinalIn`).
 */
export function inPlatformLanguage(skin: Skin, language: PlatformLanguage): Skin {
  if (!isExtraLanguage(language)) return skin
  const words = PLATFORM_WORDS[language]
  return { ...skin, language, texts: { ...skin.texts, ...words.texts }, errors: { ...skin.errors, ...words.errors } }
}
