import { localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** The name of the game, as the platform's catalog names it (`name` of `game-odin` in the platform's Sanity project): the title of the gamemaster's Identity, which the pages and the share card read. */
export const TITLE = "Odin"

/**
 * What the game is, in a few lines, for the share card and the metadata of its pages: the description of the game in the platform's own Sanity project (`description` of `game-odin`, which the owner validated at the catalog's gate), the
 * one the hub shows, word for word in each language it has (one text, kept in step by hand: change one, change the other). Each is longer than the 80 characters the Launch list of the gamemaster asks for.
 */
export const DESCRIPTIONS: Localized = {
  fr: "Videz votre main en premier ! Jouez des cartes de même valeur ou de même couleur pour former un nombre plus grand que celui posé, puis récupérez une des cartes battues. Un jeu de défausse rapide.",
  en: "Be the first to empty your hand! Play cards of the same value or colour to beat the number on the table, then take back one of the beaten cards. A quick shedding game.",
  es: "¡Sé el primero en vaciar tu mano! Juega cartas del mismo valor o color para superar el número de la mesa y recupera una de las cartas vencidas. Un juego rápido de descarte.",
  de: "Werdet als Erste eure Karten los! Spielt Karten mit gleichem Wert oder gleicher Farbe, um die Zahl auf dem Tisch zu überbieten, und nehmt eine der geschlagenen Karten auf. Ein schnelles Ablegespiel.",
}

/** The publisher named on the rulebook, with the website it prints ("Check the FAQ on our website: helvetiq.com", p. 1). The web edition is not official. */
const PUBLISHER = { name: "Helvetiq", url: "https://helvetiq.com" }

/**
 * The three designers, as each rulebook writes them ("A game by Gary Kim, Hope S. Hwang and Yohan Goh", "Un jeu de Gary Kim, Hope S. Hwang et Yohan Goh"). Spanish and German have no rulebook here: they stay empty,
 * and the page reads the English line (the language asked, else English).
 */
export const AUTHORS = { fr: "Gary Kim, Hope S. Hwang et Yohan Goh", en: "Gary Kim, Hope S. Hwang and Yohan Goh" }

/**
 * The part of `settings` the content seed fills: the title and the description (the catalog's, written at go-live), the credits and the publisher. Everything else (the logo, colors, fonts, options, the rulebook PDFs that
 * `pnpm game-rules` placed) is set in the Studio and left alone. No illustrator line: `settings` has no field for one (the rulebooks name Crocotame).
 */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    title: TITLE,
    // The localized description is read first and holds every language, so the single-language `description` (French) stays empty
    descriptionI18n: localeText(DESCRIPTIONS),
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled.
    creditsAuthors: AUTHORS.fr,
    creditsAuthorsI18n: { _type: "localeString", fr: AUTHORS.fr, en: AUTHORS.en },
    publisher: PUBLISHER.name,
    publisherUrl: PUBLISHER.url,
  }
}
