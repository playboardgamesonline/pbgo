import "server-only"
import { cache } from "react"
import { bggIconUrl, bggUrl, creditLines, entryIn, pickLocalized, pictureRatio, registryRow, sizedPictureUrl, releaseYear, type CatalogEntry, type CreditLine, type GameMode, type Tint } from "@pbgo/catalog"
import { gameSeo, type GameSeo, type PageLocale } from "@pbgo/catalog/seo"
import { getCatalog } from "@pbgo/catalog/server"
import { LOCALES, type Locale } from "@pbgo/core/lib/i18n"
import { getLocale } from "@pbgo/core/lib/locale-server"
import { findGame } from "@pbgo/games/registry"
import type { GameCardProps } from "@pbgo/ui/platform/game-card"
import type { HelperOption, ModeOption } from "@pbgo/ui/platform/lobby-settings"
import { catalogCardProps, durationLabel, heroPicture, playersLabel } from "./game-card-props"
import { creditLabel } from "./i18n/credit-roles"
import { categoryName } from "./i18n/hub"
import { hrefIn } from "./i18n/locales"
import { uiWordsOf } from "./i18n/ui-words"

/** One line of a game's credits: a label and its values, each one a link when it has an address, with an icon when the site it leads to has one (`creditLines`). */
export type GameFact = CreditLine

/** A category of a game, and the games' list showing the games that have it. */
export type GameCategory = { name: string; label: string; href: string }

/** The rulebook of one language: its link, titled in that language with the game's name ("Règles du jeu - Flip 7"). */
export type GameRulebook = { language: Locale; label: string; href: string }

/** What a game's page on the hub (`/game/<slug>`) shows: the values of the game in the platform's Sanity project, whether the game is live or to come. */
export type GamePage = {
  slug: string
  name: string
  /** Live in the registry: the page's button opens the game's own site. Any other game gets a disabled "Coming soon" button. */
  live: boolean
  /** In the visitor's language, else English, else French, else any: `language` is the one taken. Null when no language has a text. */
  description: { text: string; language: Locale } | null
  /** Already formatted, like the card's ("2–5 players", "30 min"). */
  players: string | null
  /** The least players the game needs, the figure behind `players`: the button that starts a lobby waits for them. Null when the Studio has none. */
  minPlayers: number | null
  /** The most players the game takes, the other figure behind `players`: a lobby may be set for as many. Null when the Studio has none, or when the game takes any number from its least. */
  maxPlayers: number | null
  duration: string | null
  /** The weight BoardGameGeek gives the game, worded like the figures around it ("Complexity 2.4/5"): drawn between the duration and the age. Null while the Studio has none. */
  complexity: string | null
  /** Worded like the figures above, drawn beside them ("Ages 8+"). */
  age: string | null
  /** The categories of the game in the order the Studio lists them, each with the page of the games that have it (the games' list, filtered): drawn as chips under the name. */
  categories: GameCategory[]
  /** The credits one after the other: a line for each role somebody has on the game (designers, artists…), then the publishers, then the year it came out ("Released 2024": a year is all the Studio's date says for sure); only the lines that have a value. */
  facts: GameFact[]
  /** The publishers of the game that have a website, each with its address: the menu of the page on a phone leads there. Empty: it has no such row. */
  publisherSites: { name: string; href: string }[]
  /** One per language the game has a rulebook in, the visitor's language first. Empty: the page has no button for the rules. */
  rulebooks: GameRulebook[]
  /** The game's page on BoardGameGeek, with BoardGameGeek's icon (an address on this site: the server finds it there). Null when the Studio has no id for the game there: the page has no such button. */
  bgg: { href: string; icon: string } | null
  /** The pictures of the head: the game's background, drawn across the whole width of the page behind it, and its logo, drawn in place of its name. A picture the game does not have is left out: the head writes the name, and has no art. */
  hero: { logo?: string; background?: string }
  /** What the blacks of the page lean to, from the colours of the background (`tintOf` of the catalog): null, the page is the platform's black. */
  tint: Tint | null
  /** The aids that a player may have while they play, in the order the Studio lists them: a row each in the settings of a lobby. Empty: the settings have no helpers. */
  helpers: HelperOption[]
  /** The modes of the game, one choice among them (Trio: Simple or Spicy), in the order the Studio lists them, the first being the default: a card each in the settings of a lobby, keyed by the engine's option. Empty: the settings have no modes. */
  modes: ModeOption[]
  /** The games the catalog recommends with this one (docs/catalog.md), the most relevant first (its family, then the games that look like it), each as the props of its card. Empty: the page has no such section. */
  related: { slug: string; card: GameCardProps }[]
  /** What the page tells search engines and social networks: its metadata, its JSON-LD, and whether it may be indexed (`@pbgo/catalog/seo`). */
  seo: GameSeo
}

/**
 * What a rulebook is called in its own language, before the game's name. A platform text, in code: the page is the platform's, not a
 * game's, and reads no game's Sanity project. French, Spanish and German are the Studio's "game rules" label (`rulesTitle`,
 * `@pbgo/studio-kit`), English is "Rulebook" rather than the Studio's "Game rules".
 */
const RULEBOOK_TITLES: Record<Locale, string> = { fr: "Règles du jeu", en: "Rulebook", es: "Reglas del juego", de: "Spielregeln" }

/** The rulebook of every language the game has one in, the visitor's language first. */
function rulebooks(links: Partial<Record<Locale, string | null>>, locale: Locale, name: string): GameRulebook[] {
  return [locale, ...LOCALES.filter((language) => language !== locale)].flatMap((language) => {
    const href = links[language]
    return href ? [{ language, label: `${RULEBOOK_TITLES[language]} - ${name}`, href }] : []
  })
}

/** French puts a space before "!", "?", ":", ";" and "»", and after "«": one that does not break, so that a mark never starts a line alone. The other languages have none. */
export function tidySpaces(text: string, language: string): string {
  return language === "fr" ? text.replace(/ (?=[!?:;»])/g, "\u00a0").replace(/« /g, "«\u00a0") : text
}

/** The credits with one line for the roles that the very same people have ("Designer, Artist"): the labels are not drawn, so two lines would show the same names twice. */
export function mergeCredits(lines: GameFact[]): GameFact[] {
  const merged: GameFact[] = []
  const names = (line: GameFact) => line.values.map((value) => value.text).join("\n")
  for (const line of lines) {
    const same = merged.findIndex((other) => names(other) === names(line) && [...other.values, ...line.values].every((value) => value.href === undefined))
    if (same === -1) merged.push(line)
    else merged[same] = { ...line, label: `${merged[same]!.label}, ${line.label}` }
  }
  return merged
}

/** The game's page on BoardGameGeek and the icon that draws its link: both come from its id there, so a game has both or neither. */
function bggLink(game: CatalogEntry["game"]): GamePage["bgg"] {
  const href = bggUrl(game)
  const icon = bggIconUrl(game)
  return href && icon ? { href, icon } : null
}

/** A mode of the game as the lobby's card draws it: its name and what it changes in the language of the page (else English), and its picture, the cards it is played with, sized for the card. */
function modeOption(mode: GameMode, locale: Locale): ModeOption {
  return {
    id: mode.key,
    label: mode.names[locale] ?? mode.title,
    description: pickLocalized(mode.descriptions, locale),
    coverUrl: mode.picture ? sizedPictureUrl(mode.picture, 480) : null,
    coverRatio: pictureRatio(mode.picture),
    iconUrl: mode.icon ? sizedPictureUrl(mode.icon, 160) : null,
  }
}

/**
 * The page of one entry of the catalog, the same for every game: its game in the Studio worded for the visitor, then the cards of its related
 * games. `entry.related` is already ranked (`rankRelated`), listed games only, never the entry itself.
 */
function gamePage(entry: CatalogEntry, entries: CatalogEntry[], locale: Locale, page: PageLocale): GamePage {
  const { game } = entry
  // The text is in the language of the page (its address), else English: the English page reads English whatever the visitor's cookie says, so that a crawler and a visitor see the same page
  // A language the Studio writes no description in (it writes four) reads the English one, and says so (`description.language`)
  const textLocale: Locale = (LOCALES as readonly string[]).includes(page) ? (page as Locale) : "en"
  const description = pickLocalized(game.descriptions, textLocale)
  const year = releaseYear(game)
  const words = uiWordsOf(page)
  return {
    slug: entry.slug,
    name: game.name,
    live: entry.live,
    description: description && { ...description, text: tidySpaces(description.text, description.language) },
    players: playersLabel(game.players, page) ?? null,
    minPlayers: game.players?.min ?? null,
    maxPlayers: game.players?.max ?? null,
    duration: durationLabel(game.duration, page) ?? null,
    complexity: game.complexity === null ? null : words.table.complexity(game.complexity.toFixed(1)),
    age: game.age === null ? null : words.table.ages(game.age),
    categories: game.categories.map((name) => ({ name, label: categoryName(name, page), href: hrefIn(`/games?${new URLSearchParams({ category: name })}`, page) })),
    facts: mergeCredits([...creditLines(game), ...(year === null ? [] : [{ label: "Released", values: [{ text: year }] }])].map((line) => ({ ...line, label: creditLabel(line.label, page) }))),
    publisherSites: game.publishers.flatMap(({ name, url }) => (url ? [{ name, href: url }] : [])),
    rulebooks: rulebooks(game.rules, locale, game.name),
    bgg: bggLink(game),
    hero: heroPicture(game),
    tint: game.tint,
    helpers: game.helpers.map(({ key, title }) => ({ id: key, label: title })),
    modes: game.modes.map((mode) => modeOption(mode, textLocale)),
    related: entry.related.flatMap((slug) => {
      const related = entries.find((candidate) => candidate.slug === slug)
      return related ? [{ slug, card: catalogCardProps(related, page) }] : []
    }),
    seo: gameSeo(entry, description, page),
  }
}

/**
 * In development every game of the registry has a page, the demo template and a game under construction included: `pnpm dev` opens a game at `/<slug>` (which shows this page), and a game that was just made has no game in the Studio
 * yet, and the template never has one. It is the registry's row, with nothing but a name and the figures it knows. A deployment lists only what the catalog announces.
 */
function developmentEntry(slug: string, page: PageLocale): CatalogEntry | null {
  const game = process.env.NODE_ENV === "development" ? findGame(slug) : null
  return game ? entryIn({ slug, live: game.live, indexable: false, game: registryRow(game), related: [] }, page) : null
}

/**
 * The page of a game of the catalog (`/game/<slug>`), null when the catalog does not list the slug: the page then answers 404.
 * Every game's page is its game in the Studio, so while the platform's Sanity project cannot be read only the live games have a page, from the registry.
 * Read once per request, however many times the page and its metadata ask. `page` is the language of the page's address (`/game/<slug>` English, `/fr/game/<slug>` French): its text, its figures and its SEO. The visitor's own language
 * (their cookie) only orders the rulebooks, and reading it makes the page dynamic.
 */
export const getGamePage = cache(async (slug: string, page: PageLocale = "en"): Promise<GamePage | null> => {
  const { entries } = await getCatalog(page)
  const entry = entries.find((candidate) => candidate.slug === slug) ?? developmentEntry(slug, page)
  if (!entry) return null
  return gamePage(entry, entries, await getLocale(), page)
})
