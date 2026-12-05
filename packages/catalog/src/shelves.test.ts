import { describe, expect, it } from "vitest"
import { SHELF_MAX, gameShelves } from "./shelves"

type Game = Parameters<typeof gameShelves>[0][number] & { slug: string }

function game(slug: string, over: Partial<Game> = {}): Game {
  return {
    slug,
    name: slug,
    live: false,
    order: null,
    addedAt: null,
    players: { min: 2, max: 4 },
    complexity: 2,
    categories: [],
    ...over,
  }
}

const slugsOf = (shelves: ReturnType<typeof gameShelves<Game>>, id: string) => shelves.find((shelf) => shelf.id === id)?.games.map((g) => g.slug)

describe("gameShelves", () => {
  it("picks party, cooperative, bluff and expert games from their figures and categories, the live games first", () => {
    const party = ["a", "b", "c", "d"].map((n) => game(`party-${n}`, { players: { min: 3, max: n === "a" ? null : 8 }, complexity: 1.2, live: n === "d" }))
    const heavyCrowd = game("heavy-crowd", { players: { min: 3, max: 8 }, complexity: 3 })
    expect(slugsOf(gameShelves([...party, heavyCrowd]), "party")).toEqual(["party-d", "party-a", "party-b", "party-c"])

    const experts = ["a", "b", "c", "d"].map((n) => game(`expert-${n}`, { complexity: 2.5 }))
    expect(slugsOf(gameShelves([...experts, game("light", { complexity: 1.1 })]), "expert")).toEqual(["expert-a", "expert-b", "expert-c", "expert-d"])

    const coop = ["a", "b", "c", "d"].map((n) => game(`coop-${n}`, { categories: ["Cooperation"] }))
    expect(slugsOf(gameShelves(coop), "coop")).toHaveLength(4)

    const bluff = ["a", "b", "c", "d"].map((n) => game(`bluff-${n}`, { categories: ["Hidden role"] }))
    expect(slugsOf(gameShelves(bluff), "bluff")).toHaveLength(4)
  })

  it("puts the games made for two first on the two-player shelf", () => {
    const games = [game("small-a"), game("small-b"), game("duel-a", { players: { min: 2, max: 2 } }), game("duel-b", { players: { min: 2, max: 2 } }), game("big", { players: { min: 2, max: 8 } })]
    expect(slugsOf(gameShelves(games), "duo")).toEqual(["duel-a", "duel-b", "small-a", "small-b"])
  })

  it("leaves out a shelf with too few games and cuts a long one", () => {
    const shelves = gameShelves([game("a", { complexity: 3 }), game("b", { complexity: 3 })])
    expect(shelves.find((s) => s.id === "expert")).toBeUndefined()
    const many = Array.from({ length: 30 }, (_, n) => game(`e-${n}`, { complexity: 3 }))
    expect(gameShelves(many).find((s) => s.id === "expert")?.games).toHaveLength(SHELF_MAX)
  })

  it("comes in the owner's order: party, cooperative, bluff, expert, two-player", () => {
    const games = [
      ...["a", "b", "c", "d"].map((n) => game(`p-${n}`, { players: { min: 2, max: 8 }, complexity: 1.2, categories: ["Cooperation", "Hidden role"] })),
      ...["a", "b", "c", "d"].map((n) => game(`x-${n}`, { players: { min: 2, max: 2 }, complexity: 3 })),
    ]
    expect(gameShelves(games).map((s) => s.id)).toEqual(["party", "coop", "bluff", "expert", "duo"])
  })
})
