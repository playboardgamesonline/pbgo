// The two phrases that a game's page is found by. They live in a file of their own, with no import, so that `pnpm check:production` (run by Node itself, which cannot load `seo.ts`: its imports have no
// extension) says exactly the words that the page says: `seo.ts` re-exports them and builds the page's title and description from them, and the checks of production read them from here.

/**
 * The languages a game's page is written in, each at an address of its own: English at `/game/<slug>`, French at `/fr/game/<slug>`. The French page is for the searches made in French
 * ("jouer à Skyjo en ligne"): its title, heading, description and last line are French, the rest of the hub is English until the language pass.
 */
export const PAGE_LOCALES = ["en", "fr"] as const
export type PageLocale = (typeof PAGE_LOCALES)[number]

/** The address of a page of the hub in a language: the path as it is in English, under `/fr` in French. */
export const localePath = (path: string, locale: PageLocale) => (locale === "en" ? path : `/${locale}${path === "/" ? "" : path}`)

/** The phrase that a game's page is found by, "Play Courtisans Online" ("Jouer à Courtisans en ligne"): its title in search results and its heading. */
export const playTitle = (name: string, locale: PageLocale = "en") => (locale === "fr" ? `Jouer à ${name} en ligne` : `Play ${name} Online`)

/**
 * The sentence that opens the description of a game's page in search results and on social cards: it starts with the phrase, "Play Courtisans
 * online". A game that is not live cannot be played yet, and its description says it is coming soon, so that a search result never promises a
 * table that is not there (the line of the page itself, `playLine`, is the same for every game: the page says the rest).
 */
export const playLead = ({ name, live }: { name: string; live: boolean }, locale: PageLocale = "en") =>
  locale === "fr"
    ? live
      ? `Jouez à ${name} en ligne gratuitement et sans téléchargement, avec vos amis et des joueurs du monde entier.`
      : `Jouer à ${name} en ligne : bientôt disponible.`
    : live
      ? `Play ${name} online for free, no download, with friends and players from around the world.`
      : `Play ${name} online, coming soon.`
