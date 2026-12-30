import { describe, expect, it } from "vitest"
import { HOME_SHELVES, SHELF_MAX, SHELF_MIN, SHELF_PAGES, SHELVES, gameShelves, shelfGames, shelfHref, shelfOfQuery, shelfOfSlug, shelvesWithPages, varyShelves } from "./shelves"

type Game = Parameters<typeof gameShelves>[0][number] & { slug: string }

function game(slug: string, over: Partial<Game> = {}): Game {
  return {
    slug,
    name: slug,
    live: false,
    order: null,
    addedAt: null,
    players: { min: 2, max: 4 },
    duration: 45,
    complexity: 2,
    age: 10,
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

  it("picks the narrower kinds from the duration, the age, the categories and the fewest players, after the ones of the home, which keeps its own", () => {
    const four = (kind: string, over: Partial<Game>) => ["a", "b", "c", "d"].map((n) => game(`${kind}-${n}`, { players: { min: 3, max: 5 }, ...over }))
    const games = [
      ...four("quick", { duration: 20 }),
      ...four("deduction", { categories: ["Deduction"] }),
      ...four("kids", { age: 7 }),
      ...four("takethat", { categories: ["Take that"] }),
      ...four("tricks", { categories: ["Folds"] }),
      ...four("solo", { players: { min: 1, max: 5 } }),
      game("silent", { players: null, duration: null, age: null }),
    ]
    const shelves = gameShelves(games)
    expect(shelves.map((shelf) => shelf.id)).toEqual(["quick", "deduction", "kids", "takethat", "tricks", "solo"])
    for (const { id, games: found } of shelves) expect(found.map((one) => one.slug)).toEqual(["a", "b", "c", "d"].map((n) => `${id}-${n}`))
    expect(gameShelves(games, HOME_SHELVES)).toEqual([])
  })
})

describe("the pages of the shelves", () => {
  it("gives every shelf a page of its own with a distinct address, which a slug finds back", () => {
    const slugs = SHELVES.map((id) => SHELF_PAGES[id].slug)
    expect(new Set(slugs).size).toBe(SHELVES.length)
    for (const id of SHELVES) {
      expect(shelfOfSlug(SHELF_PAGES[id].slug)?.id).toBe(id)
      expect(shelfHref(id)).toBe(`/games/${SHELF_PAGES[id].slug}`)
      expect(SHELF_PAGES[id].description.length).toBeLessThanOrEqual(160)
    }
    expect(shelfOfSlug("nope")).toBeUndefined()
  })

  it("lists every game of a shelf on its page, not the first ones of the row", () => {
    const many = Array.from({ length: SHELF_MAX + 3 }, (_, n) => game(`coop-${n}`, { categories: ["Cooperation"] }))
    expect(shelfGames(many, "coop")).toHaveLength(SHELF_MAX + 3)
    expect(gameShelves(many).find((shelf) => shelf.id === "coop")?.games).toHaveLength(SHELF_MAX)
  })

  it("gives a page only to the shelves the home draws, and each row the address of its page", () => {
    const coop = Array.from({ length: SHELF_MIN }, (_, n) => game(`coop-${n}`, { categories: ["Cooperation"], players: { min: 3, max: 5 } }))
    const few = Array.from({ length: SHELF_MIN - 1 }, (_, n) => game(`bluff-${n}`, { categories: ["Bluff"], players: { min: 3, max: 5 } }))
    expect(shelvesWithPages([...coop, ...few]).map((page) => page.id)).toEqual(["coop"])
    expect(gameShelves([...coop, ...few]).map((shelf) => [shelf.id, shelf.href])).toEqual([["coop", "/games/cooperative"]])
  })
})

describe("shelfOfQuery", () => {
  it("finds the shelf a search names, however it is written", () => {
    expect(shelfOfQuery("party")?.slug).toBe("party")
    expect(shelfOfQuery("  Party Games ")?.slug).toBe("party")
    expect(shelfOfQuery("co-op")?.slug).toBe("cooperative")
    expect(shelfOfQuery("2 players")?.slug).toBe("two-player")
    expect(shelfOfQuery("Hidden roles")?.slug).toBe("bluff")
    expect(shelfOfQuery("expert game")?.slug).toBe("expert")
    expect(shelfOfQuery("Trick-taking games")?.slug).toBe("trick-taking")
    expect(shelfOfQuery("solo")?.slug).toBe("solo")
  })

  it("finds none for any other search", () => {
    expect(shelfOfQuery("")).toBeUndefined()
    expect(shelfOfQuery("games")).toBeUndefined()
    expect(shelfOfQuery("party animals")).toBeUndefined()
    expect(shelfOfQuery("skyjo")).toBeUndefined()
  })
})

describe("varyShelves", () => {
  it("opens each row on live games the rows over it did not open on, the games to come last", () => {
    const party = { players: { min: 2, max: 8 }, complexity: 1, categories: ["Cooperation"], live: true }
    const games = [...["a", "b", "c", "d", "e", "f"].map((slug, order) => game(slug, { ...party, order })), game("soon", { ...party, live: false })]
    const shelves = varyShelves(gameShelves(games), ["a", "b"])
    expect(slugsOf(shelves, "party")).toEqual(["c", "d", "e", "f", "a", "b", "soon"])
    // Everything was seen by then: the order of the trend again
    expect(slugsOf(shelves, "coop")).toEqual(["a", "b", "c", "d", "e", "f", "soon"])
  })
})
