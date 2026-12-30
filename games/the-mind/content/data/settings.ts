import { localeString } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** The description of the game in the platform's catalog, word for word, in its four languages */
const DESCRIPTIONS = {
  en: "Play your numbered cards in ascending order… without talking or giving signs. You have to feel the right moment, together. A surprising cooperative game that levels up with every round you clear.",
  fr: "Jouez vos cartes numérotées dans l'ordre croissant… sans vous parler ni faire de signe. Il faut sentir le bon moment, ensemble. Un jeu coopératif étonnant qui monte en niveau à chaque manche réussie.",
  es: "Jugad vuestras cartas numeradas en orden ascendente… sin hablar ni hacer señas. Hay que sentir el momento justo, juntos. Un sorprendente juego cooperativo que sube de nivel en cada ronda superada.",
  de: "Spielt eure Zahlenkarten in aufsteigender Reihenfolge – ohne zu sprechen oder Zeichen zu geben. Ihr müsst gemeinsam den richtigen Moment spüren. Ein verblüffendes Koop-Spiel, das mit jeder geschafften Runde schwerer wird.",
}

const AUTHOR = "Wolfgang Warsch"

/** The title, the description and the credits. The rulebooks come with `pnpm game-rules`, the rest is set in the Studio */
export const buildSettings = (): SeedDoc => ({
  _id: SETTINGS_ID,
  _type: "settings",
  title: "The Mind",
  descriptionI18n: { _type: "localeText", ...DESCRIPTIONS },
  creditsAuthors: AUTHOR,
  creditsAuthorsI18n: localeString({ fr: AUTHOR, en: AUTHOR, es: AUTHOR, de: AUTHOR }),
  publisher: "Nürnberger-Spielkarten-Verlag",
  publisherUrl: "https://www.nsv.de",
  // The French rulebook the platform's catalog links to; the English one is a file of the settings (`pnpm game-rules`)
  rulesPdfFr: "https://media.play-in.com/pdf/rules_games/the_mind_regles_fr.pdf",
})
