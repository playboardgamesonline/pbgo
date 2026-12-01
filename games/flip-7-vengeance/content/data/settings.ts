import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/**
 * What the game is, in a few lines, for the share card and the metadata of its pages: the description of the game in the platform's own Sanity project, the one the hub shows, word for word in each language (one text, kept in step by hand:
 * change one, change the other). Each is longer than the 80 characters the Launch list of the gamemaster asks for.
 */
export const DESCRIPTIONS: Localized = {
  fr: "Une suite autonome de Flip 7 dont les cartes action agressives permettent de voler des points, de forcer les autres joueurs à retourner des cartes supplémentaires ou de réduire les scores.",
  en: "A standalone follow-up with aggressive action cards that let players steal points, force others to flip extra cards or reduce scores. As in the original, flip cards one by one and avoid duplicate numbers, which make you bust.",
  es: "Una secuela independiente de Flip 7 cuyas cartas de acción agresivas permiten robar puntos, obligar a otros a voltear cartas adicionales o reducir puntuaciones.",
  de: "Ein eigenständiger Nachfolger von Flip 7, dessen aggressive Aktionskarten es erlauben, Punkte zu stehlen, andere zum Aufdecken zusätzlicher Karten zu zwingen oder Punktzahlen zu kürzen.",
}

/** The two designers the booklets name (the back cover of the English one, the cover of the French one); each language writes its own conjunction. */
export const AUTHORS: Localized = {
  fr: "Eric Olsen et Alyssa Swatek",
  en: "Eric Olsen and Alyssa Swatek",
  es: "Eric Olsen y Alyssa Swatek",
  de: "Eric Olsen und Alyssa Swatek",
}

/** The publisher of the English edition, the one the rules spec follows (The Op Games, USAopoly, LLC), with the address the platform's catalog gives it. The web edition is not official. */
const PUBLISHER = { name: "The Op Games", url: "https://theop.games/" }

/**
 * The part of `settings` the content seed fills: the description, the credits and the publisher. Everything else (the title, the logo, colors, fonts, options, the rulebooks that
 * `pnpm game-rules` put in the draft) is set in the Studio and left alone. No illustrator line: `settings` has no field for one.
 */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    descriptionI18n: localeText(DESCRIPTIONS),
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled.
    creditsAuthors: AUTHORS.fr,
    creditsAuthorsI18n: localeString(AUTHORS),
    publisher: PUBLISHER.name,
    publisherUrl: PUBLISHER.url,
  }
}
