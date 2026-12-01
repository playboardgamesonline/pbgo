import { localeString } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/**
 * The publisher named on the booklet (p. 12): IELLO, whose French edition of 2016 the rules spec is read from. The web edition is not official. The booklet prints www.iello.info, the publisher's address of 2016: the link
 * is the one of the publisher in the platform's catalog, IELLO's French site, which serves that rulebook.
 */
const PUBLISHER = { name: "IELLO", url: "https://iello.fr/" }

/** The author named on the booklet (p. 12). */
const AUTHOR = "Yusuke Sato"

/**
 * The part of `settings` the content seed fills: the credits and the publisher. Everything else (identity, colors, fonts, options, the rules PDF) is set in the Studio and left alone. No illustrator line: `settings` has
 * no field for one (the booklet names Biboun). No description: it comes with go-live, from the catalog's.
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
