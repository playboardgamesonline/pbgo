import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/**
 * What the game is, in a few lines, for the share card and the metadata of its pages. The English is the description of the game in the platform's own Sanity project, the one the hub shows, word for word
 * (one text, kept in step by hand: change one, change the other); the platform's project has no other language for it yet, so the French, Spanish and German are the content agent's translations of it, for
 * the owner to read. Each is longer than the 80 characters the Launch list of the gamemaster asks for.
 */
export const DESCRIPTIONS: Localized = {
  en: "Predict how many tricks you will win and stick to it, while mission cards change the rules each round. Every misstep earns a pili, a chilli-pepper penalty, and too many pilis make you lose. A trick-taking game.",
  fr: "Annoncez combien de plis vous allez remporter et tenez parole, pendant que les cartes Mission changent les règles à chaque manche. Chaque faux pas coûte un pili, un piment de pénalité, et trop de pilis vous font perdre. Un jeu de plis.",
  es: "Predice cuántas bazas vas a ganar y cúmplelo, mientras las cartas Misión cambian las reglas en cada ronda. Cada error te cuesta un pili, una guindilla de penalización, y demasiados pilis te hacen perder. Un juego de bazas.",
  de: "Sag voraus, wie viele Stiche du machst, und halte dich daran, während Missionskarten in jeder Runde die Regeln ändern. Jeder Fehltritt bringt einen Pili ein, eine Chili-Strafe, und zu viele Pilis lassen dich verlieren. Ein Stichspiel.",
}

/** The designers, as the booklet signs its last page ("Ben, Martin & JB", p. 20): one line of names, the same in every language. */
export const AUTHORS = "Ben, Martin & JB"

/** The publisher of the edition of the rules spec, ATM Gaming, with the address the booklet prints (p. 20). The web edition is not official. */
const PUBLISHER = { name: "ATM Gaming", url: "https://www.atmgaming.com/" }

/**
 * The part of `settings` the content seed fills: the description, the credits and the publisher. Everything else (the title, the logo, colors, fonts, options, the rulebooks that `pnpm game-rules` put in the
 * draft) is set in the Studio and left alone.
 */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    descriptionI18n: localeText(DESCRIPTIONS),
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled.
    creditsAuthors: AUTHORS,
    creditsAuthorsI18n: localeString({ fr: AUTHORS, en: AUTHORS, es: AUTHORS, de: AUTHORS }),
    publisher: PUBLISHER.name,
    publisherUrl: PUBLISHER.url,
  }
}
