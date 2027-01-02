import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { bggEntry, bggPicture, BggUnavailable, candidatesOf, searchBgg } from "./bgg"

const found = (...games: [number, string][]) => `<?xml version="1.0"?><items total="${games.length}">${games.map(([id, name]) => `<item type="boardgame" id="${id}"><name type="primary" value="${name}"/></item>`).join("")}</items>`
const thing = (id: number, name: string, { raters = 10, type = "boardgame", min = 2, max = 4, picture = true } = {}) =>
  `<item type="${type}" id="${id}">${picture ? `<thumbnail>https://cf.geekdo-images.com/${id}.jpg</thumbnail>` : ""}<name type="primary" sortindex="1" value="${name}"/><yearpublished value="2020"/><minplayers value="${min}"/><maxplayers value="${max}"/><playingtime value="60"/><statistics><ratings><usersrated value="${raters}"/></ratings></statistics></item>`
const things = (...items: string[]) => `<items>${items.join("")}</items>`

const fetched = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>()
const answer = (...bodies: string[]) => bodies.forEach((body) => fetched.mockResolvedValueOnce(new Response(body)))

beforeEach(() => {
  vi.stubEnv("BGG_API_TOKEN", "secret-token")
  fetched.mockReset()
  vi.stubGlobal("fetch", fetched)
})

describe("the games of BoardGameGeek for some words", () => {
  it("puts the best known first, without the expansions nor the games the platform has", async () => {
    answer(found([1, "Dune"], [2, "Dune: Imperium"], [3, "Dune: Rise of Ix"], [4, "Dune Express"]), things(thing(2, "Dune: Imperium", { raters: 500 }), thing(3, "Dune: Rise of Ix", { type: "boardgameexpansion", raters: 900 }), thing(1, "Dune", { raters: 800 })))
    const games = await searchBgg("  DUNE ", new Set([4]))
    expect(games.map(({ name }) => name)).toEqual(["Dune", "Dune: Imperium"])
    expect(games[0]).toEqual({ id: 1, name: "Dune", year: 2020, players: { min: 2, max: 4 }, duration: 60, picture: true })
    expect(fetched.mock.calls[0]![0]).toBe("https://boardgamegeek.com/xmlapi2/search?type=boardgame&query=dune")
    expect(fetched.mock.calls[1]![0]).toMatch(/id=1,2,3$/)
  })

  it("calls a game by the name the words found, and puts a word inside another last", async () => {
    answer(found([1, "Loup Garou"], [2, "Aloup"]), things(thing(2, "Aloup", { raters: 999 }), thing(1, "Werewolf", { raters: 5 })))
    expect((await searchBgg("loup")).map(({ name }) => name)).toEqual(["Loup Garou", "Aloup"])
  })

  it("lists four at most", async () => {
    const ids = [1, 2, 3, 4, 5, 6]
    answer(found(...ids.map((id): [number, string] => [id, `Risk ${id}`])), things(...ids.map((id) => thing(id, `Risk ${id}`))))
    expect(await searchBgg("risk")).toHaveLength(4)
  })

  it("asks nothing under three letters, and no game for no result", async () => {
    expect(await searchBgg("du")).toEqual([])
    expect(fetched).not.toHaveBeenCalled()
    answer(found())
    expect(await searchBgg("zzzz")).toEqual([])
  })

  it("reads the names as they are written", () => {
    expect(candidatesOf(found([1, "Tigris &amp; Euphrates"], [1, "Other"], [2, "L&#039;Île"]))).toEqual([
      { id: 1, name: "Tigris & Euphrates" },
      { id: 2, name: "L'Île" },
    ])
  })

  it("is not available without the key, on a refusal, a queue, a page or no network, and never says the key", async () => {
    for (const response of [new Response("", { status: 429 }), new Response("", { status: 202 }), new Response("<html/>")]) {
      fetched.mockResolvedValueOnce(response)
      await expect(searchBgg("dune")).rejects.toThrow(BggUnavailable)
    }
    fetched.mockRejectedValueOnce(new Error("secret-token"))
    await expect(searchBgg("dune")).rejects.toThrow(/^BoardGameGeek could not be reached$/)
    vi.stubEnv("BGG_API_TOKEN", "")
    await expect(searchBgg("dune")).rejects.toThrow(BggUnavailable)
  })
})

describe("one game", () => {
  it("is null for an expansion", async () => {
    answer(things(thing(3, "Rise of Ix", { type: "boardgameexpansion" })))
    expect(await bggEntry(3)).toBeNull()
  })

  it("has a picture from BoardGameGeek's own host only", async () => {
    answer(things(thing(1, "Dune")))
    fetched.mockResolvedValueOnce(new Response("jpg", { headers: { "content-type": "image/jpeg" } }))
    expect((await bggPicture(1))?.type).toBe("image/jpeg")
    answer(things(thing(1, "Dune").replace("cf.geekdo-images.com", "example.test")))
    expect(await bggPicture(1)).toBeNull()
    answer(things(thing(1, "Dune")))
    fetched.mockResolvedValueOnce(new Response("<svg/>", { headers: { "content-type": "image/svg+xml" } }))
    expect(await bggPicture(1)).toBeNull()
  })
})
