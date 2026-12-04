import { localeString } from "@pbgo/content-kit"

/**
 * A word of the game, named in English as the booklet prints it, with a French DRAFT the content agent wrote for the owner to read: the owner's material has no French rulebook. Spanish and German have no
 * source and stay empty on purpose, gaps for the Studio, and the board shows the English meanwhile.
 */
export type Word = { en: string; fr: string }

/**
 * The name of a suit or of a card: a word of the game, or a proper name, the same in the four languages. A proper name is one the faces print in English whatever the language of the player (the five Pirates, the
 * two Mermaids, the Skull King), or the Jolly Roger, the name of the pirates' flag.
 */
export type Name = Word | string

/** The `localeString` the seed writes for a name. The content kit's builder refuses an empty language, so a word is written by hand, without its Spanish and German. */
export function localeName(name: Name) {
  if (typeof name === "string") return localeString({ fr: name, en: name, es: name, de: name })
  return { _type: "localeString" as const, en: name.en, fr: name.fr }
}

/** Whether a name is a word of the game, which has a French draft and no Spanish or German, rather than a proper name. */
export const isWord = (name: Name): name is Word => typeof name !== "string"
