import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/**
 * What the game is, in a few lines, for the share card and the metadata of its pages: the description of the game in the platform's own Sanity project, the one the hub shows, word for word in each language
 * (one text, kept in step by hand: change one, change the other). Each is longer than the 80 characters the Launch list of the gamemaster asks for.
 */
export const DESCRIPTIONS: Localized = {
  fr: "Un jeu de plis de pirates : à chaque manche, pariez sur le nombre exact de plis que vous allez remporter. Sirènes, pirates et le redoutable Skull King bousculent la partie.",
  en: "A pirate trick-taking game: each round, bid the exact number of tricks you will win. Mermaids, pirates and a fearsome skull-faced monarch turn every hand upside down.",
  es: "Un juego de bazas pirata: en cada ronda, apuesta el número exacto de bazas que vas a ganar. Sirenas, piratas y el temible Skull King lo ponen todo patas arriba.",
  de: "Ein Piraten-Stichspiel: Sagt in jeder Runde genau an, wie viele Stiche ihr macht. Meerjungfrauen, Piraten und der gefürchtete Skull King wirbeln jede Hand durcheinander.",
}

/** The designers, as the booklet's credits list them ("Game Design: Brent Beck, Tauni Beck, Jeff Beck", p. 20): one line of names, the same in every language. */
export const AUTHORS = "Brent Beck, Tauni Beck, Jeff Beck"

/** The publisher of the edition of the rules spec, Grandpa Beck’s Games, as the booklet writes it (p. 20), with the address the platform's catalog gives it. The web edition is not official. */
const PUBLISHER = { name: "Grandpa Beck’s Games", url: "https://www.grandpabecksgames.com/" }

/**
 * The part of `settings` the content seed fills: the description, the credits and the publisher. Everything else (the title, the logo, colors, fonts, options, the English rulebook that `pnpm game-rules` put in
 * the draft) is set in the Studio and left alone. No illustrator line: `settings` has no field for one (the booklet names Apryl Stott).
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
