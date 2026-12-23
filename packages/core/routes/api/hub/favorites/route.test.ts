import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  account: null as { id: string } | null,
  readStarredGames: vi.fn(async (_userId: string): Promise<string[]> => []),
  starGame: vi.fn(async (_userId: string, _game: string): Promise<void> => {}),
  unstarGame: vi.fn(async (_userId: string, _game: string): Promise<void> => {}),
  catalog: vi.fn(async (_slugs: readonly string[]): Promise<{ unknown: readonly string[]; complete: boolean }> => ({ unknown: [], complete: true })),
}))

vi.mock("server-only", () => ({}))
vi.mock("@pbgo/accounts/server", () => ({ getAccount: async () => mocks.account }))
vi.mock("../../../../server/player", () => ({ getPlayerId: async () => null }))
vi.mock("../../../../server/starred-games", () => ({ readStarredGames: mocks.readStarredGames, starGame: mocks.starGame, unstarGame: mocks.unstarGame }))

import { setRateLimitStore } from "../../../../server/rate-limit"
import { MemoryRateLimitStore } from "../../../../server/rate-limiter"
import { GET, postFavorite } from "./route"

const POST = postFavorite(mocks.catalog)
const ANN = "0b9f6a52-8c0e-4d6e-9d53-4a1d2f6a7c11"

const ask = () => GET(new Request("http://localhost/api/hub/favorites", { headers: { "x-forwarded-for": "1.1.1.1" } }))
const send = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request("http://localhost/api/hub/favorites", { method: "POST", headers: { "x-forwarded-for": "1.1.1.1", ...headers }, body: JSON.stringify(body) }))
const errorOf = async (response: Response) => ((await response.json()) as { error?: string }).error

beforeEach(() => {
  mocks.account = { id: ANN }
  for (const mock of [mocks.readStarredGames, mocks.starGame, mocks.unstarGame, mocks.catalog]) mock.mockReset()
  mocks.readStarredGames.mockResolvedValue([])
  mocks.catalog.mockResolvedValue({ unknown: [], complete: true })
  setRateLimitStore(new MemoryRateLimitStore())
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /api/hub/favorites", () => {
  it("gives every game the member starred, however many", async () => {
    const games = ["hanabi", "flip-7", "trio", "odin", "skyjo", "dnup", "courtisans"]
    mocks.readStarredGames.mockResolvedValue(games)
    const response = await ask()
    expect(await response.json()).toEqual({ favorites: games })
    expect(mocks.readStarredGames).toHaveBeenCalledExactlyOnceWith(ANN)
  })

  it("refuses a visitor who is not signed in", async () => {
    mocks.account = null
    const response = await ask()
    expect(response.status).toBe(401)
    expect(await errorOf(response)).toBe("NOT_SIGNED_IN")
  })

  it("says the favourites are not available where the migration is not applied", async () => {
    mocks.readStarredGames.mockRejectedValue(Object.assign(new Error("no table"), { code: "PGRST205" }))
    const response = await ask()
    expect(response.status).toBe(503)
    expect(await errorOf(response)).toBe("FAVORITES_UNAVAILABLE")
  })

  it("gives the demo account its made-up ones, and reads nothing", async () => {
    mocks.account = { id: "demo" }
    expect(((await (await ask()).json()) as { favorites: string[] }).favorites.length).toBeGreaterThan(0)
    expect(mocks.readStarredGames).not.toHaveBeenCalled()
  })
})

describe("POST /api/hub/favorites", () => {
  it("stars a game of the catalog for the account that is signed in, whatever the request says of who it is", async () => {
    const response = await send({ game: "hanabi", on: true, userId: "someone-else" })
    expect(await response.json()).toEqual({ on: true })
    expect(mocks.starGame).toHaveBeenCalledExactlyOnceWith(ANN, "hanabi")
  })

  it("takes a star back, even from a game the catalog does not list any more", async () => {
    mocks.catalog.mockResolvedValue({ unknown: ["gone"], complete: true })
    expect(await (await send({ game: "gone", on: false })).json()).toEqual({ on: false })
    expect(mocks.unstarGame).toHaveBeenCalledExactlyOnceWith(ANN, "gone")
  })

  it("refuses a game that is not in the catalog, and does not say so while the catalog cannot be read in full", async () => {
    mocks.catalog.mockResolvedValue({ unknown: ["nope"], complete: true })
    const unknown = await send({ game: "nope", on: true })
    expect([unknown.status, await errorOf(unknown)]).toEqual([404, "FAVORITE_UNKNOWN"])
    mocks.catalog.mockResolvedValue({ unknown: ["nope"], complete: false })
    const unread = await send({ game: "nope", on: true })
    expect([unread.status, await errorOf(unread)]).toEqual([503, "FAVORITES_UNAVAILABLE"])
    expect(mocks.starGame).not.toHaveBeenCalled()
  })

  it.each([[{ game: "Not A Slug", on: true }], [{ game: 7, on: true }], [{ game: "hanabi" }], [{ game: "hanabi", on: "yes" }]])("refuses a request it cannot read: %j", async (body) => {
    expect(await errorOf(await send(body))).toBe("FAVORITE_INVALID")
    expect(mocks.starGame).not.toHaveBeenCalled()
  })

  it("refuses a visitor who is not signed in, and a request from another site", async () => {
    expect((await send({ game: "hanabi", on: true }, { origin: "https://elsewhere.test" })).status).toBe(403)
    mocks.account = null
    expect((await send({ game: "hanabi", on: true })).status).toBe(401)
    expect(mocks.starGame).not.toHaveBeenCalled()
  })

  it("tells the demo account it is done, and writes nothing", async () => {
    mocks.account = { id: "demo" }
    expect(await (await send({ game: "hanabi", on: true })).json()).toEqual({ on: true })
    expect(mocks.starGame).not.toHaveBeenCalled()
  })
})
