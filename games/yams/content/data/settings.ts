import { localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** What the game is, in a few lines, for the share card and the metadata of its pages. */
export const DESCRIPTIONS: Localized = {
  fr: "Le jeu de dés des repas de famille : 5 dés, 3 lancers par tour et 13 cases à remplir, du brelan à la grande suite. Vise le bonus des 63 points et sors le Yam's.",
  en: "The family dice game: 5 dice, 3 rolls a turn and 13 boxes to fill, from three of a kind to the large straight. Aim for the 63-point bonus and roll the Yam's.",
  es: "El juego de dados de las comidas en familia: 5 dados, 3 tiradas por turno y 13 casillas que llenar, del trío a la escalera larga. Busca la bonificación de 63 puntos y saca el Yam's.",
  de: "Das Würfelspiel für Familienabende: 5 Würfel, 3 Würfe pro Zug und 13 Felder zum Ausfüllen, vom Dreierpasch bis zur großen Straße. Hol dir den Bonus ab 63 Punkten und würfle den Yam's.",
}

/** The part of `settings` the content seed fills: the description. A traditional game has no author and no publisher; everything else (the title, the logo, colors, fonts, options) is set in the Studio and left alone. */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    descriptionI18n: localeText(DESCRIPTIONS),
  }
}
