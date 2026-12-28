import { localeString, localeText, type SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

const DESCRIPTIONS = {
  en: "A trick-taking game where the second-highest card takes the trick. Get as close to 40 points as you can: one point too many and the game is lost.",
  fr: "Un jeu de plis où la deuxième carte la plus forte remporte le pli. Approche-toi le plus possible de 40 points : un point de trop et la partie est perdue.",
  es: "Un juego de bazas donde la segunda carta más alta se lleva la baza. Acércate todo lo posible a 40 puntos: un punto de más y pierdes la partida.",
  de: "Ein Stichspiel, bei dem die zweithöchste Karte den Stich gewinnt. Komm so nah wie möglich an 40 Punkte heran: ein Punkt zu viel und das Spiel ist verloren.",
}

/** The designer, the publisher of the 2026 edition: the booklet's credits. The colors, the fonts and the rulebook are set in the Studio */
export const buildSettings = (): SeedDoc => ({
  _id: SETTINGS_ID,
  _type: "settings",
  descriptionI18n: localeText(DESCRIPTIONS),
  creditsAuthors: "ctr",
  creditsAuthorsI18n: localeString({ en: "ctr", fr: "ctr", es: "ctr", de: "ctr" }),
  publisher: "Office Dog",
  publisherUrl: "https://www.officedoggames.com/",
})
