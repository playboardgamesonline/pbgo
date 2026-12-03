import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const SETTINGS_ID = "settings"

/** The name of the game: the `name` of its game in the platform's own Sanity project (`game-time-bomb`), the one the hub shows, the owner's choice (PLT-80). */
export const TITLE = "TimeBomb"

/**
 * What the game is, in a few lines, for the share card and the metadata of its pages: the `description` of the game in the platform's own Sanity project (`game-time-bomb`), the one the hub shows and the owner validated at the catalog gate,
 * word for word in each language, its punctuation included (one text, kept in step by hand: change one, change the other). Each is longer than the 80 characters the Launch list of the gamemaster asks for.
 */
export const DESCRIPTIONS: Localized = {
  fr: "Les agents de Sherlock doivent désamorcer la bombe, les terroristes de Moriarty veulent la faire sauter. Chacun annonce ce qu'il a en main, vrai ou faux, puis on coupe les fils à tour de rôle. Un jeu de bluff à rôles cachés.",
  en: "Sherlock's agents must defuse the bomb while Moriarty's terrorists want it to blow. Everyone announces what they hold, truth or lie, then you take turns cutting wires. A hidden-role bluffing game.",
  es: "Los agentes de Sherlock deben desactivar la bomba y los terroristas de Moriarty quieren que explote. Cada uno anuncia lo que tiene, verdad o mentira, y por turnos se cortan cables. Un juego de faroles con roles ocultos.",
  de: "Sherlocks Agenten müssen die Bombe entschärfen, Moriartys Terroristen wollen sie hochgehen lassen. Alle sagen an, was sie auf der Hand haben – wahr oder gelogen –, dann werden reihum Drähte durchtrennt. Ein Bluffspiel mit geheimen Rollen.",
}

/**
 * The publisher named on the booklet (p. 12): IELLO, whose French edition of 2016 the rules spec is read from. The web edition is not official. The booklet prints www.iello.info, the publisher's address of 2016: the link
 * is the one of the publisher in the platform's catalog, IELLO's French site, which serves that rulebook.
 */
const PUBLISHER = { name: "IELLO", url: "https://iello.fr/" }

/** The author named on the booklet (p. 12). */
const AUTHOR = "Yusuke Sato"

/**
 * The part of `settings` the content seed fills: the title and the description, which are the catalog's (they came with go-live), the credits and the publisher. Everything else (the logo, colors, fonts, options, the rulebooks that
 * `pnpm game-rules` put in the draft) is set in the Studio and left alone. No illustrator line: `settings` has no field for one (the booklet names Biboun).
 */
export function buildSettings(): SeedDoc {
  return {
    _id: SETTINGS_ID,
    _type: "settings",
    title: TITLE,
    descriptionI18n: localeText(DESCRIPTIONS),
    // The footer reads `creditsAuthorsI18n` first and falls back to `creditsAuthors` in French only, so both are filled.
    creditsAuthors: AUTHOR,
    creditsAuthorsI18n: localeString({ fr: AUTHOR, en: AUTHOR, es: AUTHOR, de: AUTHOR }),
    publisher: PUBLISHER.name,
    publisherUrl: PUBLISHER.url,
  }
}
