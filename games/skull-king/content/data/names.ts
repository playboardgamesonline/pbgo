import { localeString } from "@pbgo/content-kit"

/**
 * A word of the game in the four languages: English as the booklet prints it, French, Spanish and German translated for the game, since the owner's material has the English booklet only.
 */
export type Word = { en: string; fr: string; es: string; de: string }

/**
 * The name of a suit or of a card: a word of the game, or a proper name, the same in the four languages. A proper name is one the faces print in English whatever the language of the player (the five Pirates, the
 * two Mermaids, the Skull King), or the Jolly Roger, the name of the pirates' flag.
 */
export type Name = Word | string

/** The `localeString` the seed writes for a name. */
export const localeName = (name: Name) => localeString(typeof name === "string" ? { fr: name, en: name, es: name, de: name } : { en: name.en, fr: name.fr, es: name.es, de: name.de })

/** Whether a name is a word of the game, translated, rather than a proper name. */
export const isWord = (name: Name): name is Word => typeof name !== "string"
