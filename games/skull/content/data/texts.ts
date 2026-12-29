import type { SeedDoc } from "@pbgo/content-kit"
import { localeString } from "@pbgo/content-kit"
import { BOARD_WORDS } from "./board-words.ts"

/** The phrase of the end of the game, one per language: it ends with the winner */
export const VICTORY_PHRASES = {
  en: ["The best bluffer at the table is {pseudo}"],
  fr: ["Le meilleur bluff de la table est celui de {pseudo}"],
  es: ["El mejor farol de la mesa es de {pseudo}"],
  de: ["Den besten Bluff am Tisch hat {pseudo}"],
}

/** The part of the shared `texts` document that the seed fills: the victory phrase and the words of the board. The engine names no word and refuses with the shared codes alone */
export const buildTexts = (): SeedDoc => ({
  _id: "texts",
  _type: "texts",
  victoryPhrases: { _type: "localeStringList", ...VICTORY_PHRASES },
  ...Object.fromEntries(BOARD_WORDS.map(({ key, ...text }) => [key, localeString(text)])),
})
