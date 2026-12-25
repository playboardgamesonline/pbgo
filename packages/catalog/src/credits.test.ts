import { describe, expect, it } from "vitest"
import { buildCatalog } from "./catalog"
import { indexCredits, PEOPLE_COUNT, suggestCredits } from "./credits"
import { indexEntry } from "./filter"
import { catalogGame } from "./testing"

const catalog = buildCatalog(
  [],
  [
    catalogGame("abyss", {
      name: "Abyss",
      creators: [{ name: "Bruno Cathala", roles: ["designer"] }, { name: "Xavier Collette", roles: ["artist"] }, { name: "Ann Editor", roles: ["editor"] }],
      publishers: [{ name: "Bombyx", url: "https://example.com" }],
    }),
    catalogGame("kingdomino", {
      name: "Kingdomino",
      creators: [{ name: "Bruno Cathala", roles: ["soloDesigner", "artist"] }],
      publishers: [{ name: "Blue Orange", url: null }, { name: "Bombyx", url: null }],
    }),
    catalogGame("zen", { name: "Zen" }),
  ],
)
const games = catalog.map((entry) => ({ ...indexEntry(entry), credits: indexCredits(entry) }))
const names = (query: string) => {
  const { people, publishers } = suggestCredits(games, query)
  return [people.map(({ name }) => name), publishers.map(({ name }) => name)]
}

describe("indexCredits", () => {
  it("keeps the designers and the artists, and a publisher's mark when it has one", () => {
    expect(games[0]!.credits.people).toEqual([{ name: "Bruno Cathala", roles: ["designer"] }, { name: "Xavier Collette", roles: ["artist"] }])
    expect(games[0]!.credits.publishers[0]!.mark).toMatch(/^\/api\/catalog\/abyss\/publisher-0/)
    expect(games[1]!.credits.publishers[0]).toEqual({ name: "Blue Orange" })
  })
})

describe("suggestCredits", () => {
  it("suggests the names the text starts a word of, once each, with every role and how many games they are on", () => {
    expect(suggestCredits(games, "cath").people).toEqual([{ name: "Bruno Cathala", roles: ["designer", "artist"], mark: undefined, games: 2 }])
    expect(names("bomb")[1]).toEqual(["Bombyx"])
    expect(names("collette xav")[0]).toEqual(["Xavier Collette"])
  })

  it("suggests who made the games it finds when the text names nobody", () => {
    expect(names("abyss")).toEqual([["Bruno Cathala", "Xavier Collette"], ["Bombyx"]])
    // In the middle of a word is no name spelled
    expect(names("athala")[1]).toEqual(["Bombyx", "Blue Orange"])
  })

  it("suggests nobody for no text, a text that finds nothing or a game with no credits", () => {
    for (const query of ["", " ", "nothing", "zen"]) expect(names(query)).toEqual([[], []])
  })

  it("stops at the most it shows", () => {
    const creators = Array.from({ length: 9 }, (_, index) => ({ name: `Ada Number${index}`, roles: ["designer" as const] }))
    const entry = buildCatalog([], [catalogGame("crowd", { name: "Crowd", creators })])[0]!
    expect(suggestCredits([{ ...indexEntry(entry), credits: indexCredits(entry) }], "ada").people).toHaveLength(PEOPLE_COUNT)
  })
})
