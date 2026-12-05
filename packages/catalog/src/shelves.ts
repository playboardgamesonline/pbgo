import { DEFAULT_SORT, type GameIndex, sortGames } from "./filter"

// The shelves of the home: rows of games picked for one kind of player or one kind of evening, each from what the catalog says of a game (its players,
// its minutes, its weight on BoardGameGeek, its categories and the day it was added), so that a game the Studio fills in lands on its shelves by itself.
// They are pure: the page gives the games and the moment, and draws what comes back.

/** The shelves, in the order of the page: what is new first, then the moments of play (short, party), then the tables (two, five), then the kinds of game (cooperative, bluff, expert). */
export const SHELVES = ["new", "quick", "party", "duo", "five", "coop", "bluff", "expert"] as const
export type ShelfId = (typeof SHELVES)[number]

export type Shelf<T> = {
  id: ShelfId
  /** The title of the row, as the page shows it. */
  title: string
  /** Its games, in the order of the row. */
  games: T[]
}

/** The most games a shelf holds: a row that scrolls, so a little more than two screens of a wide window. */
export const SHELF_MAX = 12

/** The fewest games a shelf needs to be drawn: fewer is not a row worth scrolling, and the page leaves it out until the catalog has more. */
export const SHELF_MIN = 4

/** How recent a game must be to be "new this week". */
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

/** A game is quick when it lasts this many minutes or fewer. */
export const QUICK_MINUTES = 20

/** A game is for experts from this weight (BoardGameGeek's 1–5): the weight of the middle-weight family games (7 Wonders 2.3, Wingspan 2.5) and up. */
export const EXPERT_WEIGHT = 2.2

/** A party game seats this many or more, and weighs no more than `PARTY_WEIGHT` (or says no weight): light, and for a big table. */
export const PARTY_PLAYERS = 6
export const PARTY_WEIGHT = 1.8

const COOP = ["Cooperation", "Semi-cooperation"]
const BLUFF = ["Hidden role", "Betrayal", "Bluff", "Bluffing"]

type ShelfGame = Pick<GameIndex, "name" | "addedAt" | "live" | "order" | "players" | "duration" | "complexity" | "categories">

function seats<T extends ShelfGame>(game: T, count: number): boolean {
  if (!game.players) return false
  const { min, max } = game.players
  return min <= count && (max === null || max >= count)
}

function added(game: ShelfGame): number | null {
  const time = game.addedAt === null ? NaN : Date.parse(game.addedAt)
  return Number.isNaN(time) ? null : time
}

/**
 * The new games: the ones added in the week before `now`, the last added first, under "New this week"; with none that recent, the last added whatever
 * their day, under "Recently added", so that the row is never empty and never says "this week" of an older game.
 */
function newShelf<T extends ShelfGame>(games: readonly T[], now: number): Shelf<T> {
  const dated = sortGames(games, "newest").filter((game) => added(game) !== null)
  const recent = dated.filter((game) => now - (added(game) as number) <= WEEK_MS)
  return recent.length >= SHELF_MIN ? { id: "new", title: "New this week", games: recent } : { id: "new", title: "Recently added", games: dated }
}

/**
 * The shelves of the games, each cut to `SHELF_MAX` and left out with fewer than `SHELF_MIN`. Every shelf but the new one keeps the order of the catalog (Trending: the live games first, then the games to come, each by the Studio's `order`),
 * and the two-player shelf puts the games made for two first. A game that does not say a figure is on no shelf that reads it. `now` is what "this week" is counted from: the moment of the call unless given (the home is rendered again as the catalog's cache renews).
 */
export function gameShelves<T extends ShelfGame>(games: readonly T[], now: number = Date.now()): Shelf<T>[] {
  const trending = sortGames(games, DEFAULT_SORT)
  const has = (game: T, names: readonly string[]) => game.categories.some((category) => names.includes(category))
  const duoOnly = trending.filter((game) => game.players !== null && game.players.min <= 2 && game.players.max === 2)
  const duoToo = trending.filter((game) => !duoOnly.includes(game) && game.players !== null && game.players.min <= 2 && game.players.max !== null && game.players.max <= 4)

  const shelves: Shelf<T>[] = [
    newShelf(games, now),
    { id: "quick", title: "Quick games", games: trending.filter((game) => game.duration !== null && game.duration <= QUICK_MINUTES) },
    {
      id: "party",
      title: "Party games",
      games: trending.filter((game) => game.players !== null && (game.players.max === null || game.players.max >= PARTY_PLAYERS) && (game.complexity === null || game.complexity <= PARTY_WEIGHT)),
    },
    { id: "duo", title: "Two-player games", games: [...duoOnly, ...duoToo] },
    { id: "five", title: "Games for five", games: trending.filter((game) => seats(game, 5)) },
    { id: "coop", title: "Cooperative games", games: trending.filter((game) => has(game, COOP)) },
    { id: "bluff", title: "Bluff and hidden roles", games: trending.filter((game) => has(game, BLUFF)) },
    { id: "expert", title: "Expert games", games: trending.filter((game) => game.complexity !== null && game.complexity >= EXPERT_WEIGHT) },
  ]
  return shelves.filter((shelf) => shelf.games.length >= SHELF_MIN).map((shelf) => ({ ...shelf, games: shelf.games.slice(0, SHELF_MAX) }))
}
