import { DEFAULT_SORT, type GameIndex, sortGames, words } from "./filter"

// The shelves of the home: rows of games picked for one kind of player or one kind of evening, each from what the catalog says of a game (its players,
// its weight on BoardGameGeek and its categories), so that a game the Studio fills in lands on its shelves by itself.
// They are pure: the page gives the games and draws what comes back.

/** The shelves of the home, in the order of the page: the party games first, then cooperative, bluff and hidden roles, expert and two-player games (the owner's pick, 2026-12-05). */
export const HOME_SHELVES = ["party", "coop", "bluff", "expert", "duo"] as const

/** Every shelf, as `/games` stacks them: the ones of the home, then narrower and narrower kinds of games (the owner, 2026-12-30). */
export const SHELVES = [...HOME_SHELVES, "quick", "deduction", "kids", "takethat", "tricks", "solo"] as const
export type ShelfId = (typeof SHELVES)[number]

export type Shelf<T> = {
  id: ShelfId
  /** The title of the row, as the page shows it. */
  title: string
  /** The address of the shelf's own page, which lists all its games: `/games/<slug>`. */
  href: string
  /** Its games, in the order of the row. */
  games: T[]
}

/** The most games a shelf holds: a row that scrolls, so a little more than two screens of a wide window. */
export const SHELF_MAX = 12

/** The fewest games a shelf needs to be drawn: fewer is not a row worth scrolling, and the page leaves it out until the catalog has more. */
export const SHELF_MIN = 4

/** A game is for experts from this weight (BoardGameGeek's 1–5): the weight of the middle-weight family games (7 Wonders 2.3, Wingspan 2.5) and up. */
export const EXPERT_WEIGHT = 2.2

/** A party game seats this many or more, and weighs no more than `PARTY_WEIGHT` (or says no weight): light, and for a big table. */
export const PARTY_PLAYERS = 6
export const PARTY_WEIGHT = 1.8

/** A quick game lasts this many minutes or less. */
export const QUICK_MINUTES = 20

/** A game to play with children asks for this age or less: most light games say 8, so a game that says less was made with younger ones in mind. */
export const KIDS_AGE = 7

/**
 * The page of a shelf (`/games/<slug>`): every game of the shelf, not the first `SHELF_MAX`, under a heading and a few words, for a visitor who searches for a kind of game
 * ("cooperative games to play online") rather than for one game. `slug` is part of the address and never changes once published; `heading` is the page's `h1`, `title` its
 * `<title>` (the layout adds the site's name) and `description` the line under the heading and the meta description.
 */
export type ShelfPage = { id: ShelfId; slug: string; heading: string; title: string; description: string }

export const SHELF_PAGES: Record<ShelfId, ShelfPage> = {
  party: {
    id: "party",
    slug: "party",
    heading: "Party games",
    title: "Party games to play online with friends",
    description: "Light games for a big table: six players or more, rules learnt in a minute, and laughs from the first turn. Play them free in your browser.",
  },
  coop: {
    id: "coop",
    slug: "cooperative",
    heading: "Cooperative games",
    title: "Cooperative board games to play online",
    description: "Win or lose together: board and card games where the players are one team against the game. Play them free in your browser with your friends.",
  },
  bluff: {
    id: "bluff",
    slug: "bluff",
    heading: "Bluff and hidden roles",
    title: "Bluff and hidden role games to play online",
    description: "Lie, suspect, unmask: games of bluff, betrayal and hidden roles, where reading the other players is the whole game. Play them free in your browser.",
  },
  expert: {
    id: "expert",
    slug: "expert",
    heading: "Expert games",
    title: "Expert board games to play online",
    description: "Deeper games for players who like to plan: more choices, more strategy, longer evenings. Play them free in your browser with your friends.",
  },
  duo: {
    id: "duo",
    slug: "two-player",
    heading: "Two-player games",
    title: "Two-player board games to play online",
    description: "Board and card games for two, the ones made for a duel first, then the ones that play just as well at two. Play them free in your browser.",
  },
  quick: {
    id: "quick",
    slug: "quick",
    heading: "Quick games",
    title: "Quick board games to play online",
    description: "Games that are over in 20 minutes or less: one between two meetings, or 3 in a row. Play them free in your browser with your friends.",
  },
  deduction: {
    id: "deduction",
    slug: "deduction",
    heading: "Deduction games",
    title: "Deduction games to play online",
    description: "Clues, crossed-out options and a flash of insight: games where the one who works it out first wins. Play them free in your browser with your friends.",
  },
  kids: {
    id: "kids",
    slug: "kids",
    heading: "Games to play with children",
    title: "Board games to play online with children",
    description: "Simple rules and short turns, from 7 years old or younger, for children and adults at the same table. Play them free in your browser.",
  },
  takethat: {
    id: "takethat",
    slug: "take-that",
    heading: "Dirty tricks",
    title: "Take that games to play online",
    description: "Steal, sabotage, betray: games where the best move is the one that ruins someone else's. Play them free in your browser with your friends.",
  },
  tricks: {
    id: "tricks",
    slug: "trick-taking",
    heading: "Trick-taking games",
    title: "Trick-taking card games to play online",
    description: "Follow the suit, trump, take the trick or dodge it: the great family of trick-taking card games. Play them free in your browser with your friends.",
  },
  solo: {
    id: "solo",
    slug: "solo",
    heading: "Games to play solo",
    title: "Board games to play solo online",
    description: "Board and card games that also play with a single player, for the evenings when nobody is around. Play them free in your browser.",
  },
}

/** The shelf whose page has this slug, if one has. */
export function shelfOfSlug(slug: string): ShelfPage | undefined {
  return SHELVES.map((id) => SHELF_PAGES[id]).find((page) => page.slug === slug)
}

/** The address of a shelf's page. */
export function shelfHref(id: ShelfId): string {
  return `/games/${SHELF_PAGES[id].slug}`
}

const COOP = ["Cooperation", "Semi-cooperation"]
const BLUFF = ["Hidden role", "Betrayal", "Bluff", "Bluffing"]
const DEDUCTION = ["Deduction"]
const TAKE_THAT = ["Take that", "Betrayal"]
const TRICKS = ["Folds"]

type ShelfGame = Pick<GameIndex, "name" | "addedAt" | "live" | "order" | "players" | "duration" | "complexity" | "age" | "categories">

/**
 * Every game of one shelf, in the order of the catalog (Trending: the live games first, then the games to come, each by the Studio's `order`), the two-player shelf putting the games made for
 * two first. Not cut: the page of a shelf lists them all. A game that does not say a figure is on no shelf that reads it.
 */
export function shelfGames<T extends ShelfGame>(games: readonly T[], id: ShelfId): T[] {
  const trending = sortGames(games, DEFAULT_SORT)
  const has = (game: T, names: readonly string[]) => game.categories.some((category) => names.includes(category))
  switch (id) {
    case "party":
      return trending.filter((game) => game.players !== null && (game.players.max === null || game.players.max >= PARTY_PLAYERS) && (game.complexity === null || game.complexity <= PARTY_WEIGHT))
    case "coop":
      return trending.filter((game) => has(game, COOP))
    case "bluff":
      return trending.filter((game) => has(game, BLUFF))
    case "expert":
      return trending.filter((game) => game.complexity !== null && game.complexity >= EXPERT_WEIGHT)
    case "duo": {
      const duoOnly = trending.filter((game) => game.players !== null && game.players.min <= 2 && game.players.max === 2)
      const duoToo = trending.filter((game) => !duoOnly.includes(game) && game.players !== null && game.players.min <= 2 && game.players.max !== null && game.players.max <= 4)
      return [...duoOnly, ...duoToo]
    }
    case "quick":
      return trending.filter((game) => game.duration !== null && game.duration <= QUICK_MINUTES)
    case "deduction":
      return trending.filter((game) => has(game, DEDUCTION))
    case "kids":
      return trending.filter((game) => game.age !== null && game.age <= KIDS_AGE)
    case "takethat":
      return trending.filter((game) => has(game, TAKE_THAT))
    case "tricks":
      return trending.filter((game) => has(game, TRICKS))
    case "solo":
      return trending.filter((game) => game.players?.min === 1)
  }
}

/** The shelves whose page is worth having: the ones with `SHELF_MIN` games or more, like the rows. The others answer 404 and are not in the sitemap. */
export function shelvesWithPages<T extends ShelfGame>(games: readonly T[]): ShelfPage[] {
  return SHELVES.filter((id) => shelfGames(games, id).length >= SHELF_MIN).map((id) => SHELF_PAGES[id])
}

/**
 * The shelves of the games, `ids` in their order (all of them, or `HOME_SHELVES`), each cut to `SHELF_MAX` and left out with fewer than `SHELF_MIN` (`shelfGames`), each with the address of its own page.
 */
export function gameShelves<T extends ShelfGame>(games: readonly T[], ids: readonly ShelfId[] = SHELVES): Shelf<T>[] {
  return ids.map((id): Shelf<T> => ({ id, title: SHELF_PAGES[id].heading, href: shelfHref(id), games: shelfGames(games, id) }))
    .filter((shelf) => shelf.games.length >= SHELF_MIN)
    .map((shelf) => ({ ...shelf, games: shelf.games.slice(0, SHELF_MAX) }))
}

/** What a visitor types for each shelf, in the words of `words` (lower case, no accent, no punctuation), "game" or "games" after it or not. */
const SHELF_QUERIES: Record<ShelfId, readonly string[]> = {
  party: ["party"],
  coop: ["cooperative", "coop", "co op"],
  bluff: ["bluff", "bluffing", "hidden role", "hidden roles", "bluff and hidden roles"],
  expert: ["expert"],
  duo: ["two player", "two players", "2 player", "2 players", "duo"],
  quick: ["quick", "short", "fast"],
  deduction: ["deduction"],
  kids: ["kids", "children", "for kids", "for children", "with children"],
  takethat: ["take that", "dirty tricks"],
  tricks: ["trick taking", "tricks"],
  solo: ["solo", "solitaire", "one player", "1 player", "single player"],
}

/**
 * The shelf a search sent from the home is the name of ("party", "Party games", "co-op", "2 players"), whose page is its results (`/games/party`), or none. Only a text alone: a search that
 * also picks a filter is not a shelf.
 */
export function shelfOfQuery(query: string): ShelfPage | undefined {
  const typed = words(query).join(" ").replace(/ games?$/, "")
  if (typed === "") return undefined
  const id = SHELVES.find((shelf) => SHELF_QUERIES[shelf].includes(typed))
  return id === undefined ? undefined : SHELF_PAGES[id]
}

/** How many games of a row are in view when a page opens on a desktop: what a row must not repeat of the ones over it (`varyShelves`). */
export const ROW_IN_VIEW = 4

/**
 * The same shelves for a page that stacks them (`/games`), each opening on games that the rows over it did not open on: with few live games the first ones of the trend would otherwise start every row. In each shelf
 * the live games that were not seen yet come first, then the live ones that were, then the games to come, each group in the order it had. `seen` are the slugs the page showed before the first shelf.
 */
export function varyShelves<T extends ShelfGame & { slug: string }>(shelves: readonly Shelf<T>[], seen: readonly string[]): Shelf<T>[] {
  const shown = new Set(seen)
  return shelves.map((shelf) => {
    const place = (game: T) => (!game.live ? 2 : shown.has(game.slug) ? 1 : 0)
    const games = [...shelf.games].sort((a, b) => place(a) - place(b))
    for (const { slug } of games.slice(0, ROW_IN_VIEW)) shown.add(slug)
    return { ...shelf, games }
  })
}
