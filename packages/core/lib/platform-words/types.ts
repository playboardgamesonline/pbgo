import type { PlatformLanguage } from "@pbgo/accounts/language"
import type { UiTextKey } from "@pbgo/studio-kit/constants"
import type { Locale } from "../i18n"

/**
 * The languages of the platform that the games do not have (their Sanity projects hold French, English, Spanish and German): a visitor who reads one of them plays a game
 * in English, and the platform's own words on the game's screen (the `UI_TEXTS`: start screen, menus, chat, end screen…) and its error messages are in their language.
 */
export type ExtraLanguage = Exclude<PlatformLanguage, Locale | "en-GB">

/** Every word of the platform on a game's screen in one language: each `UI_TEXTS` label, and the messages of the platform's error codes. */
export type PlatformWords = { texts: Record<UiTextKey, string>; errors: Record<string, string> }
