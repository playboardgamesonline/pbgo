import { localeString } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** The description of the game in the platform's catalog, word for word, in its four languages */
const DESCRIPTIONS = {
  en: "Together, play all 98 cards onto four piles, two going up and two going down, without saying any numbers. Drop hints carefully so the piles do not get stuck. A cooperative game.",
  fr: "Ensemble, posez les 98 cartes sur quatre piles, deux montantes et deux descendantes, sans dire de chiffres. Communiquez à demi-mot pour ne pas bloquer les piles. Un jeu coopératif.",
  es: "Juntos, colocad las 98 cartas en cuatro montones, dos ascendentes y dos descendentes, sin decir números. Daos pistas con cuidado para no bloquear los montones. Un juego cooperativo.",
  de: "Legt gemeinsam alle 98 Karten auf vier Stapel, zwei aufsteigend und zwei absteigend, ohne Zahlen zu nennen. Gebt vorsichtige Hinweise, damit kein Stapel blockiert. Ein Koop-Spiel.",
}

const AUTHOR = "Steffen Benndorf"

/** The title, the description and the credits. The rulebooks come with `pnpm game-rules`, the rest is set in the Studio */
export const buildSettings = (): SeedDoc => ({
  _id: SETTINGS_ID,
  _type: "settings",
  title: "The Game",
  descriptionI18n: { _type: "localeText", ...DESCRIPTIONS },
  creditsAuthors: AUTHOR,
  creditsAuthorsI18n: localeString({ fr: AUTHOR, en: AUTHOR, es: AUTHOR, de: AUTHOR }),
  publisher: "Nürnberger-Spielkarten-Verlag",
  publisherUrl: "https://www.nsv.de",
})
