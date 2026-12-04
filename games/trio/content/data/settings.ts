import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** The name of the game, as its entry of the platform's catalog (`game-trio` of the platform's Sanity project) and the registry write it: the title of the Identity page of the gamemaster, which the Launch list asks for. */
export const TITLE = "Trio"

/**
 * What the game is, in a few lines, for the share card and the metadata of its pages: the description of the game in the platform's own Sanity project, the one the hub shows, word for word in each language
 * (one text, kept in step by hand: change one, change the other; the English and the French have the straight apostrophe the catalog has). Each is longer than the 80 characters the Launch list of the
 * gamemaster asks for.
 */
export const DESCRIPTIONS: Localized = {
  fr: "Trouvez trois cartes identiques en révélant la plus petite ou la plus grande carte d'un joueur, ou une carte du centre. Mémoire et déduction : le premier à réunir trois trios, ou le trio de 7, l'emporte.",
  en: "Find three matching cards by revealing a player's lowest or highest card, or one from the middle. Memory and deduction: the first to collect three sets, or the three 7s, wins.",
  es: "Encuentra tres cartas iguales revelando la carta más baja o más alta de un jugador, o una del centro. Memoria y deducción: gana quien reúna tres tríos, o el trío de 7.",
  de: "Findet drei gleiche Karten, indem ihr die niedrigste oder höchste Karte einer Person oder eine Karte aus der Mitte aufdeckt. Merken und kombinieren: Wer zuerst drei Trios oder das 7er-Trio hat, gewinnt.",
}

/** The author, as the three rulebooks name her ("A game by Kaya Miyano", "Un jeu de Kaya Miyano", "Ein Spiel von Kaya Miyano"): one name, the same in every language. */
const AUTHOR = "Kaya Miyano"

/** The publisher of the edition of the rules spec, Cocktail Games, with the address the platform's catalog gives it: the rulebooks print none. The web edition is not official. */
const PUBLISHER = { name: "Cocktail Games", url: "https://www.cocktailgames.com/" }

/**
 * The part of `settings` the content seed fills: the title (go-live, GAM-136), the description, the credits and the publisher. Everything else (the logo, colors, fonts, options, the rulebooks that
 * `pnpm game-rules` put in the draft) is set in the Studio and left alone. No illustrator line: `settings` has no field for one (the rulebooks name Laura Michaud).
 */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    title: TITLE,
    descriptionI18n: localeText(DESCRIPTIONS),
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled.
    creditsAuthors: AUTHOR,
    creditsAuthorsI18n: localeString({ fr: AUTHOR, en: AUTHOR, es: AUTHOR, de: AUTHOR }),
    publisher: PUBLISHER.name,
    publisherUrl: PUBLISHER.url,
  }
}
