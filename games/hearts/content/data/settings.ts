import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** What the game is, in a few lines, for the share card and the metadata of its pages. */
export const DESCRIPTIONS: Localized = {
  fr: "Le grand classique des jeux de plis : évite les cœurs et surtout la dame de pique, qui vaut 13 points. Ou prends tout d’un coup et fais le grand chelem pour retourner la partie.",
  en: "The great trick-taking classic: dodge every heart and above all the queen of spades, worth 13 points. Or take them all in one round and shoot the moon to turn the game around.",
  es: "El gran clásico de las bazas: esquiva los corazones y sobre todo la reina de picas, que vale 13 puntos. O llévatelos todos en una ronda y dispara a la luna para darle la vuelta.",
  de: "Der große Stichspiel-Klassiker: Weiche allen Herzen aus und vor allem der Pik-Dame, die 13 Punkte zählt. Oder hol dir alles in einer Runde und schieß den Mond, um das Spiel zu drehen.",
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
