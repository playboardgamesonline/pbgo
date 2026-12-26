import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** What the game is, in a few lines, for the share card and the metadata of its pages. */
export const DESCRIPTIONS: Localized = {
  fr: "Le jeu de cartes préféré des Français, à 4 en 2 équipes : prends à l’atout, fais tes plis avec le valet et le 9, annonce belote et rebelote, et remplis ton contrat avant l’équipe adverse.",
  en: "France’s favourite card game, for 4 in 2 teams: take a trump, win tricks with its jack and its 9, call belote and rebelote, and make your contract before the other team.",
  es: "El juego de cartas favorito de Francia, para 4 en 2 equipos: elige el triunfo, gana bazas con su jota y su 9, canta belote y rebelote, y cumple tu contrato antes que el otro equipo.",
  de: "Das Lieblingskartenspiel Frankreichs, zu 4 in 2 Teams: Wähle den Trumpf, gewinne Stiche mit seinem Buben und der 9, sage Belote und Rebelote an und erfülle dein Spiel vor dem anderen Team.",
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
