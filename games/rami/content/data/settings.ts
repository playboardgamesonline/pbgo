import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** What the game is, in a few lines, for the share card and the metadata of its pages. */
export const DESCRIPTIONS: Localized = {
  fr: "Le rami des soirées en famille, de 2 à 6 joueurs avec 2 jeux et 4 jokers : pioche, forme des suites et des brelans, ouvre avec 51 points, complète les combinaisons de la table et sois le premier à te débarrasser de tes cartes.",
  en: "The family rummy, for 2 to 6 players with 2 decks and 4 jokers: draw, make runs and sets, open with 51 points, add to the melds on the table and be the first to get rid of your cards.",
  es: "El rummy de las veladas en familia, de 2 a 6 jugadores con 2 barajas y 4 comodines: roba, forma escaleras y grupos, abre con 51 puntos, añade a las combinaciones de la mesa y sé el primero en quedarte sin cartas.",
  de: "Das Familien-Rommé, für 2 bis 6 Spieler mit 2 Kartenspielen und 4 Jokern: Ziehe, bilde Folgen und Sätze, lege mit 51 Punkten aus, lege an die Kombinationen des Tisches an und werde als Erster deine Karten los.",
}

/** A traditional game: no author, no publisher. The credit goes to the deck the faces come from. */
const DECK_CREDIT = "Cards: Vector Playing Cards, Byron Knoll (public domain) · Back: BdRGames (CC0)"

/** The part of `settings` the content seed fills: the description and the credit line. Everything else (the title, the logo, colors, fonts, options) is set in the Studio and left alone. */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    descriptionI18n: localeText(DESCRIPTIONS),
    creditsAuthors: DECK_CREDIT,
    creditsAuthorsI18n: localeString({ fr: "Cartes : Vector Playing Cards, Byron Knoll (domaine public) · Dos : BdRGames (CC0)", en: DECK_CREDIT, es: "Cartas: Vector Playing Cards, Byron Knoll (dominio público) · Dorso: BdRGames (CC0)", de: "Karten: Vector Playing Cards, Byron Knoll (gemeinfrei) · Rückseite: BdRGames (CC0)" }),
  }
}
