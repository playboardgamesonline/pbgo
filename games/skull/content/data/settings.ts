import type { Localized, SeedDoc } from "@pbgo/content-kit"
import { localeString, localeText } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** What the game is, for the share card and the metadata of its pages. The English is the description of the platform's catalog, word for word; the others are translations of it, for the owner to read */
export const DESCRIPTIONS: Localized = {
  en: "A bluffing and risk-taking game: each turn, lay a disc face down or bid how many discs you can flip without uncovering a skull. Hit a skull and you lose a disc. Win two challenges, or be the last player standing, to take the game.",
  fr: "Un jeu de bluff et de prise de risque : à ton tour, pose un disque face cachée ou parie sur le nombre de disques que tu peux retourner sans révéler de crâne. Si tu tombes sur un crâne, tu perds un disque. Réussis deux défis, ou reste le dernier en jeu, pour gagner la partie.",
  es: "Un juego de faroles y riesgo: en tu turno, coloca un disco boca abajo o apuesta cuántos discos puedes descubrir sin revelar una Calavera. Si te sale una Calavera, pierdes un disco. Supera dos desafíos, o queda en juego hasta el final, para ganar la partida.",
  de: "Ein Spiel um Bluff und Risiko: Lege in deinem Zug eine Scheibe verdeckt ab oder biete, wie viele Scheiben du aufdecken kannst, ohne einen Totenkopf zu finden. Triffst du auf einen Totenkopf, verlierst du eine Scheibe. Schaffe zwei Herausforderungen oder bleibe als Letztes im Spiel, um zu gewinnen.",
}

/** The designer, as the box signs it (the artwork is by Tom Vuarchex) */
export const AUTHORS = "Hervé Marly"

/** The publisher's own rulebooks, the links that the platform's catalog has too: there is none in Spanish or German */
export const RULES = {
  en: "https://cdn.svc.asmodee.net/production-spacecowboys/uploads/2025/11/SKULL_RULES_EN.pdf",
  fr: "https://cdn.svc.asmodee.net/production-spacecowboys/uploads/2025/12/SKULL_RULES_FR.pdf",
} as const

/** The part of `settings` the seed fills; the colours and the fonts are set in the Studio and left alone */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    title: "Skull",
    descriptionI18n: localeText(DESCRIPTIONS),
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled
    creditsAuthors: AUTHORS,
    creditsAuthorsI18n: localeString({ fr: AUTHORS, en: AUTHORS, es: AUTHORS, de: AUTHORS }),
    publisher: "Space Cowboys",
    publisherUrl: "https://www.spacecowboys-games.com/",
    rulesPdfEn: RULES.en,
    rulesPdfFr: RULES.fr,
  }
}
