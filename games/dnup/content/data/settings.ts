import { localeString } from "@pbgo/content-kit"
import type { LanguageId, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** The name of the game, as its entry of the platform's catalog writes it (`game-dnup` of the platform's Sanity project): dnup, in lower case, the way the logo and the four rulebooks write it. */
export const TITLE = "dnup"

/**
 * What the game is, in a few lines, for the share card and the metadata of its pages. The English is the description of the game in the platform's own Sanity project, the one the hub shows and the owner validated at the catalog gate, word for word
 * (one text, kept in step by hand: change one, change the other). The catalog has it in English only: the French is a translation written for the game, in the words of the French rulebook (débarrassez-vous, série, même taille, valeur supérieure,
 * retourner), for the owner to read. Each is longer than the 80 characters the Launch list of the gamemaster asks for. Spanish and German come later and stay empty meanwhile: a language with no description of its own reads the English. The
 * single-language `description` of `settings` held French before the localized one existed: the localized one is read first and holds every language, so it is left empty.
 */
export const DESCRIPTIONS: Partial<Record<LanguageId, string>> & Record<"en" | "fr", string> = {
  en: "Race to empty your hand by laying down sets of matching cards. A higher-valued set of equal size sends a weaker one back to its owner, and cards returning to a hand are turned 180 degrees, swapping their two numbers. A fast card game.",
  fr: "Débarrassez-vous de vos cartes au plus vite en posant des séries de cartes de même valeur. Une série de même taille et de valeur supérieure renvoie la plus faible dans la main de son propriétaire, et les cartes qui reviennent en main sont retournées de 180 degrés, ce qui échange leurs deux nombres. Un jeu de cartes rapide.",
}

/**
 * The publisher, as the four rulebooks of the edition print it (p. 2: "© Asmodee Group 2026", Asmodee Group SAS, www.asmodee.com), named as the scout kept it: Asmodee. The web edition is not official.
 */
const PUBLISHER = { name: "Asmodee", url: "https://www.asmodee.com" }

/** The author, as the four rulebooks name him (p. 2, beside the bulb). */
const AUTHOR = "Kei Kajino"

/**
 * The part of `settings` the content seed fills: the title, the description, the credits and the publisher. Everything else (the pictures, colors, fonts, options, the rules PDFs, which `pnpm game-rules` put in the draft) is set in the Studio and left
 * alone. No illustrator line: `settings` has no field for one (the rulebooks name Gilles-Romain Fonteny beside the brush). The description is a `localeText` of the languages that have one: the content kit's builder refuses an empty language, and Spanish
 * and German are empty on purpose.
 */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    title: TITLE,
    descriptionI18n: { _type: "localeText", ...DESCRIPTIONS },
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled.
    creditsAuthors: AUTHOR,
    creditsAuthorsI18n: localeString({ fr: AUTHOR, en: AUTHOR, es: AUTHOR, de: AUTHOR }),
    publisher: PUBLISHER.name,
    publisherUrl: PUBLISHER.url,
  }
}
