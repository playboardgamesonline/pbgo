import { localeString } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/**
 * The publisher, as the four rulebooks of the edition print it (p. 2: "© Asmodee Group 2026", Asmodee Group SAS, www.asmodee.com), named as the scout kept it: Asmodee. The web edition is not official.
 */
const PUBLISHER = { name: "Asmodee", url: "https://www.asmodee.com" }

/** The author, as the four rulebooks name him (p. 2, beside the bulb). */
const AUTHOR = "Kei Kajino"

/**
 * The part of `settings` the content seed fills: the credits and the publisher. Everything else (identity, colors, fonts, options, the rules PDFs, which `pnpm game-rules` put in the draft) is set in the
 * Studio and left alone. No illustrator line: `settings` has no field for one (the rulebooks name Gilles-Romain Fonteny beside the brush). No description: its four languages come with go-live.
 */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled.
    creditsAuthors: AUTHOR,
    creditsAuthorsI18n: localeString({ fr: AUTHOR, en: AUTHOR, es: AUTHOR, de: AUTHOR }),
    publisher: PUBLISHER.name,
    publisherUrl: PUBLISHER.url,
  }
}
