import { describe, expect, it } from "vitest"
import { SHELF_MAX, gameShelves } from "./shelves"

const NOW = Date.parse("2026-12-05T12:00:00Z")
const DAY = 24 * 60 * 60 * 1000

type Game = Parameters<typeof gameShelves>[0][number] & { slug: string }

function game(slug: string, over: Partial<Game> = {}): Game {
  return {
    slug,
    name: slug,
    live: false,
    order: null,
    addedAt: new Date(NOW - 30 * DAY).toISOString(),
    players: { min: 2, max: 4 },
    duration: 30,
    complexity: 2,
    categories: [],
    ...over,
  }
}

const slugsOf = (shelves: ReturnType<typeof gameShelves<Game>>, id: string) => shelves.find((shelf) => shelf.id === id)?.games.map((g) => g.slug)

describe("gameShelves", () => {
  it("says 'New this week' only of games added in the last seven days, the last added first", () => {
    const games = [1, 2, 3, 4].map((n) => game(`new-${n}`, { addedAt: new Date(NOW - n * DAY).toISOString() }))
    const shelves = gameShelves([...games, game("old")], NOW)
    const shelf = shelves.find((s) => s.id === "new")
    expect(shelf?.title).toBe("New this week")
    expect(shelf?.games.map((g) => g.slug)).toEqual(["new-1", "new-2", "new-3", "new-4"])
  })

  it("falls back to 'Recently added' when the week has too few games", () => {
    const games = [10, 20, 30, 40].map((n) => game(`g-${n}`, { addedAt: new Date(NOW - n * DAY).toISOString() }))
    const shelf = gameShelves(games, NOW).find((s) => s.id === "new")
    expect(shelf?.title).toBe("Recently added")
    expect(shelf?.games[0]?.slug).toBe("g-10")
  })

  it("picks quick, party, expert, five, coop and bluff games from their figures and categories, the live games first", () => {
    const games = [
      game("quick-a", { duration: 15 }),
      game("quick-b", { duration: 20, live: true }),
      game("quick-c", { duration: 10 }),
      game("quick-d", { duration: 5 }),
      game("slow", { duration: 21 }),
    ]
    expect(slugsOf(gameShelves(games, NOW), "quick")).toEqual(["quick-b", "quick-a", "quick-c", "quick-d"])

    const party = ["a", "b", "c", "d"].map((n) => game(`party-${n}`, { players: { min: 3, max: n === "a" ? null : 8 }, complexity: 1.2 }))
    const heavyCrowd = game("heavy-crowd", { players: { min: 3, max: 8 }, complexity: 3 })
    expect(slugsOf(gameShelves([...party, heavyCrowd], NOW), "party")).toEqual(["party-a", "party-b", "party-c", "party-d"])

    const experts = ["a", "b", "c", "d"].map((n) => game(`expert-${n}`, { complexity: 2.5 }))
    expect(slugsOf(gameShelves([...experts, game("light", { complexity: 1.1 })], NOW), "expert")).toEqual(["expert-a", "expert-b", "expert-c", "expert-d"])

    const coop = ["a", "b", "c", "d"].map((n) => game(`coop-${n}`, { categories: ["Cooperation"] }))
    expect(slugsOf(gameShelves(coop, NOW), "coop")).toHaveLength(4)

    const bluff = ["a", "b", "c", "d"].map((n) => game(`bluff-${n}`, { categories: ["Hidden role"] }))
    expect(slugsOf(gameShelves(bluff, NOW), "bluff")).toHaveLength(4)

    const five = ["a", "b", "c", "d"].map((n) => game(`five-${n}`, { players: { min: 2, max: 5 } }))
    expect(slugsOf(gameShelves([...five, game("four")], NOW), "five")).toEqual(["five-a", "five-b", "five-c", "five-d"])
  })

  it("puts the games made for two first on the two-player shelf", () => {
    const games = [game("small-a"), game("small-b"), game("duel-a", { players: { min: 2, max: 2 } }), game("duel-b", { players: { min: 2, max: 2 } }), game("big", { players: { min: 2, max: 8 } })]
    expect(slugsOf(gameShelves(games, NOW), "duo")).toEqual(["duel-a", "duel-b", "small-a", "small-b"])
  })

  it("leaves out a shelf with too few games and cuts a long one", () => {
    const shelves = gameShelves([game("a", { duration: 10 }), game("b", { duration: 10 })], NOW)
    expect(shelves.find((s) => s.id === "quick")).toBeUndefined()
    const many = Array.from({ length: 30 }, (_, n) => game(`q-${n}`, { duration: 10 }))
    expect(gameShelves(many, NOW).find((s) => s.id === "quick")?.games).toHaveLength(SHELF_MAX)
  })
})
