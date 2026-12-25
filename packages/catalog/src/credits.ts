// The people and the publishers that the search of the games suggests beside the games, as a pure model: what of a game's credits goes to the browser (`indexCredits`) and which names a text suggests (`suggestCredits`).
// No I/O and no framework in this file: the browser, the tests and Node read it as it is (docs/catalog.md).

import { publisherIconUrl, sizedPictureUrl, type CatalogEntry } from "./catalog"
import { filterGames, NO_FILTER, normalize, suggestGames, words, type GameIndex } from "./filter"

/** What the suggestions say a person does: the designers (of the solo mode too) and the artists. The other people of the credits are found by the search and not suggested. */
export type SuggestedRole = "designer" | "artist"

/** The credits of a game that the suggestions read. `mark` is a publisher's logo, else the icon of its website; left out when it has neither. */
export type GameCredits = { people: { name: string; roles: SuggestedRole[] }[]; publishers: { name: string; mark?: string }[] }

/** A name the field suggests: a person with what they do, or a publisher with its mark, and how many games a search of that name finds. */
export type SuggestedCredit = { name: string; roles: SuggestedRole[]; mark?: string; games: number }

/** The most people, and the most publishers, the suggestions offer: with their headings, as tall as the six games beside them. */
export const PEOPLE_COUNT = 5
export const PUBLISHER_COUNT = 4

/** How wide a publisher's logo is asked of the image CDN: twice its small frame and more, for a sharp one on a dense screen. */
const MARK_WIDTH = 160

/** The designers and artists of a game, then its publishers, as the page sends them to the browser. */
export function indexCredits({ game }: CatalogEntry): GameCredits {
  return {
    people: game.creators.flatMap(({ name, roles }) => {
      const suggested: SuggestedRole[] = []
      if (roles.includes("designer") || roles.includes("soloDesigner")) suggested.push("designer")
      if (roles.includes("artist")) suggested.push("artist")
      return suggested.length > 0 ? [{ name, roles: suggested }] : []
    }),
    publishers: game.publishers.map(({ name, logo }, index) => {
      const mark = logo ? sizedPictureUrl(logo, MARK_WIDTH) : publisherIconUrl(game, index)
      return mark ? { name, mark } : { name }
    }),
  }
}

type Named = { name: string; roles?: readonly SuggestedRole[]; mark?: string }

/** Each name once, with every role it has and the first mark it comes with. */
function merged(credits: readonly Named[]): Map<string, Omit<SuggestedCredit, "games">> {
  const byName = new Map<string, Omit<SuggestedCredit, "games">>()
  for (const { name, roles = [], mark } of credits) {
    const known = byName.get(normalize(name))
    if (!known) byName.set(normalize(name), { name, roles: [...roles], mark })
    else {
      for (const role of roles) if (!known.roles.includes(role)) known.roles.push(role)
      known.mark ??= mark
    }
  }
  return byName
}

/**
 * The people and the publishers a search field suggests beside the games of `suggestGames`. In each of the two lists, the names the text spells the start of ("cath" for Bruno Cathala: every word typed starts a word of
 * the name); when it spells none, the ones credited on the games it suggests, so that "skyjo" says who made it. In the order the games came in. None for a text that finds nothing.
 */
export function suggestCredits<T extends GameIndex & { credits: GameCredits }>(games: readonly T[], query: string): { people: SuggestedCredit[]; publishers: SuggestedCredit[] } {
  const typed = words(query)
  if (typed.length === 0) return { people: [], publishers: [] }
  const suggested = suggestGames(games, query)

  const pick = (of: (game: T) => readonly Named[], limit: number): SuggestedCredit[] => {
    // From every game, so that a name has all its roles whichever game suggests it
    const all = merged(games.flatMap(of))
    const spelled = [...all.values()].filter(({ name }) => {
      const parts = words(name)
      return typed.every((term) => parts.some((part) => part.startsWith(term)))
    })
    const names = spelled.length > 0 ? spelled : [...merged(suggested.flatMap(of)).keys()].map((key) => all.get(key)!)
    return names.slice(0, limit).map((credit) => ({ ...credit, games: filterGames(games, { ...NO_FILTER, query: credit.name }).length }))
  }
  return { people: pick((game) => game.credits.people, PEOPLE_COUNT), publishers: pick((game) => game.credits.publishers, PUBLISHER_COUNT) }
}
