import { localeString } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/**
 * What the game is, in a few lines, for the share card and the metadata of its pages: the description of the game in the platform's own Sanity project (`description` of
 * `game-the-crew-the-quest-for-planet-nine`, the one the hub shows), word for word in the one language it has, English (one text, kept in step by hand: change one, change the other). French, Spanish and German
 * have no source: they stay empty on purpose, gaps for the gamemaster, and a page reads the English meanwhile. It is longer than the 80 characters the Launch list of the gamemaster asks for.
 */
export const DESCRIPTION_EN =
  "A cooperative take on trick-taking, set in space: the crew wins or loses as one. Each mission has its own goal, often about which player must take which card, and talking about your hand is restricted, so every card you play is a message."

/** The author, as the rulebook's credits name him ("Author: Thomas Sing", p. 22): one name, the same in every language. */
export const AUTHOR = "Thomas Sing"

/**
 * The publisher, KOSMOS: the name on the cover of the rulebook and on the box, and the first publisher of the game's entry in the platform's catalog, with the address the catalog gives it. The credits of the English
 * edition (p. 22) name Franckh-Kosmos Verlags-GmbH & Co. KG, and Thames & Kosmos, LLC, which distributes it in North America. The web edition is not official.
 */
export const PUBLISHER = { name: "KOSMOS", url: "https://www.kosmos.de/en" }

/**
 * The part of `settings` the content seed fills: the description, the credits and the publisher. Everything else (the title, which go-live writes, the logo, colors, fonts, options, the English rulebook that
 * `pnpm game-rules` put in the draft) is set in the Studio and left alone. No illustrator line: `settings` has no field for one (the credits name Marco Armbruster).
 */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    // The content kit's builder refuses an empty language, so the English-only description is written by hand. The localized description is read first, so the single-language `description` (French) stays empty
    descriptionI18n: { _type: "localeText", en: DESCRIPTION_EN },
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled.
    creditsAuthors: AUTHOR,
    creditsAuthorsI18n: localeString({ fr: AUTHOR, en: AUTHOR, es: AUTHOR, de: AUTHOR }),
    publisher: PUBLISHER.name,
    publisherUrl: PUBLISHER.url,
  }
}
