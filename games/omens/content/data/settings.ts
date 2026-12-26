import { localeString, localeText } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"
import { SETTINGS_ID } from "./art-manifest.ts"

/** The designer, as the entry of the platform's catalog names them: the same in every language */
const AUTHOR = "Maxime Rambourg"

/** The name, the credits and the description, word for word the one of the game in the platform's catalog. The rulebook goes in with `pnpm game-rules`; the logo is an art slot; the look is set in the gamemaster. */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    title: "Présages",
    descriptionI18n: localeText({
      fr: "Un jeu de plis d'ambiance où chaque manche apporte son lot de présages. Lisez les signes, anticipez vos adversaires et remportez les bons plis.",
      en: "A light trick-taking game where every round brings its share of portents. Read the signs, anticipate your opponents and win the right tricks.",
      es: "Un juego de bazas ligero en el que cada ronda trae sus presagios. Lee las señales, anticípate a tus rivales y gana las bazas adecuadas.",
      de: "Ein lockeres Stichspiel, bei dem jede Runde neue Vorzeichen bringt. Deutet die Zeichen, durchschaut eure Gegner und gewinnt die richtigen Stiche.",
    }),
    creditsAuthors: AUTHOR,
    creditsAuthorsI18n: localeString({ fr: AUTHOR, en: AUTHOR, es: AUTHOR, de: AUTHOR }),
    publisher: "Spiral Éditions",
  }
}
