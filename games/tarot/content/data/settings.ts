import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** What the game is, in a few lines, for the share card and the metadata of its pages. */
export const DESCRIPTIONS: Localized = {
  fr: "Le Tarot français, de 3 à 5 joueurs avec ses 78 cartes : prends une petite ou une garde, compose ton écart avec le chien, sauve tes bouts et mène le petit au bout contre toute la table.",
  en: "French Tarot, for 3 to 5 players with its 78 cards: bid a petite or a garde, build your discard from the chien, keep your bouts and bring the petit to the last trick against the whole table.",
  es: "El Tarot francés, de 3 a 5 jugadores con sus 78 cartas: apuesta una pequeña o una guardia, aparta con el perro, guarda tus bouts y lleva el pequeño a la última baza contra toda la mesa.",
  de: "Das französische Tarock, für 3 bis 5 Spieler mit 78 Karten: Biete eine Kleine oder eine Garde, lege mit dem Hund ab, rette deine Oudler und bring den Pagat in den letzten Stich, gegen den ganzen Tisch.",
}

/** A traditional game: no author, no publisher. The credit goes to the deck the faces come from. */
const DECK_CREDIT = "Suit cards: Vector Playing Cards, Byron Knoll (public domain) · Back: BdRGames (CC0)"

/** The part of `settings` the content seed fills: the description and the credit line. Everything else (the title, the logo, colors, fonts, options) is set in the Studio and left alone. */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    descriptionI18n: localeText(DESCRIPTIONS),
    creditsAuthors: DECK_CREDIT,
    creditsAuthorsI18n: localeString({ fr: "Cartes de couleur : Vector Playing Cards, Byron Knoll (domaine public) · Dos : BdRGames (CC0)", en: DECK_CREDIT, es: "Cartas de palo: Vector Playing Cards, Byron Knoll (dominio público) · Dorso: BdRGames (CC0)", de: "Farbkarten: Vector Playing Cards, Byron Knoll (gemeinfrei) · Rückseite: BdRGames (CC0)" }),
  }
}
