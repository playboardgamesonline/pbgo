import { describe, expect, it } from "vitest"
import type { CatalogEntry } from "@pbgo/catalog"
import { featuredGame, heroGames, HERO_MAX, spotlightGame, topGames } from "./games-page"

const entry = (slug: string, live = true, art = true) =>
  ({
    slug,
    live,
    game: { slug, name: slug, descriptions: { en: "In English" }, players: { min: 2, max: 4 }, duration: null, pictures: art ? { background: "https://cdn.sanity.io/images/p/d/a-10x10.jpg" } : {} },
  }) as unknown as CatalogEntry

const slugs = (games: ReturnType<typeof heroGames>) => games.map((game) => game.entry.slug)

describe("heroGames", () => {
  const entries = ["a", "b", "c", "d"].map((slug) => entry(slug))

  it("opens on the new games and fills up with the most played ones", () => {
    expect(slugs(heroGames(entries, [{ slug: "c", at: "2026-12-30" }]))).toEqual(["c", "a", "b"])
    expect(heroGames(entries, [{ slug: "c", at: "2026-12-30" }]).map((game) => game.launchedAt)).toEqual(["2026-12-30", null, null])
  })

  it("leaves out a game that is not live or has no background, and stops at the most", () => {
    const many = Array.from({ length: 8 }, (_, i) => entry(`n${i}`))
    expect(slugs(heroGames(many, many.map(({ slug }) => ({ slug, at: "2026-12-30" }))))).toHaveLength(HERO_MAX)
    expect(slugs(heroGames([entry("soon", false), entry("plain", true, false), entry("a")], [{ slug: "soon", at: "2026-12-30" }, { slug: "plain", at: "2026-12-30" }]))).toEqual(["a"])
  })
})

describe("spotlightGame", () => {
  const entries = ["d", "a", "c", "b"].map((slug) => entry(slug))
  const now = new Date("2026-12-30T12:00:00Z")
  const later = (days: number) => new Date(now.getTime() + days * 86_400_000)

  it("shows a game the page has not shown, another one the week after, whatever the trend", () => {
    const picked = spotlightGame(entries, ["a", "b"], now)
    expect(["c", "d"]).toContain(picked?.slug)
    expect(spotlightGame([...entries].reverse(), ["a", "b"], now)?.slug).toBe(picked?.slug)
    expect(spotlightGame(entries, ["a", "b"], later(7))?.slug).not.toBe(picked?.slug)
  })

  it("has none when they were all shown", () => {
    expect(spotlightGame(entries, ["a", "b", "c", "d"], now)).toBeNull()
  })
})

describe("featuredGame", () => {
  it("reads the English description in a language the Studio does not write, and leaves out a figure it does not have", () => {
    const game = featuredGame(entry("a"), "ja")
    expect(game.description).toEqual({ language: "en", text: "In English" })
    expect(game.facts).toHaveLength(1)
    expect(game.href).toBe("/ja/game/a")
  })
})

describe("topGames", () => {
  it("orders the live games by their players, the trend between two that have as many", () => {
    const games = ["a", "b", "c", "d", "soon"].map((slug) => ({ slug, live: slug !== "soon" }))
    expect(topGames(games, { b: 4, c: 9, d: 4, soon: 20 }, 3).map((game) => game.slug)).toEqual(["c", "b", "d"])
    expect(topGames(games, {}, 10).map((game) => game.slug)).toEqual(["a", "b", "c", "d"])
  })
})
