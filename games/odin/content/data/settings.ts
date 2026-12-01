import type { SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** The publisher named on the rulebook, with the website it prints ("Check the FAQ on our website: helvetiq.com", p. 1). The web edition is not official. */
const PUBLISHER = { name: "Helvetiq", url: "https://helvetiq.com" }

/**
 * The three designers, as each rulebook writes them ("A game by Gary Kim, Hope S. Hwang and Yohan Goh", "Un jeu de Gary Kim, Hope S. Hwang et Yohan Goh"). Spanish and German have no rulebook here: they stay empty,
 * and the page reads the English line (the language asked, else English).
 */
export const AUTHORS = { fr: "Gary Kim, Hope S. Hwang et Yohan Goh", en: "Gary Kim, Hope S. Hwang and Yohan Goh" }

/**
 * The part of `settings` the content seed fills: the credits and the publisher. Everything else (identity, colors, fonts, options, the rulebook PDFs that `pnpm game-rules` placed) is set in the Studio and left alone.
 * No illustrator line: `settings` has no field for one (the rulebooks name Crocotame). No description: the catalog's comes with go-live.
 */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled.
    creditsAuthors: AUTHORS.fr,
    creditsAuthorsI18n: { _type: "localeString", fr: AUTHORS.fr, en: AUTHORS.en },
    publisher: PUBLISHER.name,
    publisherUrl: PUBLISHER.url,
  }
}
