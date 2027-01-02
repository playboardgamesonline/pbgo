import { beforeEach, describe, expect, it, vi } from "vitest"

const ME = "00000000-0000-4000-8000-000000000001"
const KEY = "3f0c8e0e-8a40-4f0f-9d5a-0d7a1f1d2c3b"
type Row = Record<string, unknown>

const h = vi.hoisted(() => ({
  wishes: [] as Record<string, unknown>[],
  terms: [] as Record<string, unknown>[],
  error: null as { code: string } | null,
  counted: [] as unknown[],
  account: null as { id: string; email?: string } | null,
  entry: vi.fn(async (id: number): Promise<unknown> => ({ id, name: "Dune", year: 2019 })),
}))

vi.mock("server-only", () => ({}))
vi.mock("./player", () => ({ getPlayerId: async () => null }))
vi.mock("@pbgo/accounts/server", () => ({ getAccount: async () => h.account }))
vi.mock("./bgg", async (original) => ({ ...(await original<typeof import("./bgg")>()), bggEntry: h.entry }))
vi.mock("./supabase", () => ({
  supabaseAdmin: () => ({
    rpc: async (name: string, args: unknown) => (h.counted.push([name, args]), { error: h.error }),
    from: (table: string) => {
      const rows = () => (table === "game_wishes" ? h.wishes : h.terms)
      const filters: ((row: Row) => boolean)[] = []
      let removing = false
      const query = {
        select: () => query,
        order: () => query,
        gte: (column: string, value: string) => (filters.push((row) => String(row[column]) >= value), query),
        eq: (column: string, value: unknown) => (filters.push((row) => row[column] === value), query),
        range: (from: number, to: number) => Promise.resolve({ data: rows().filter((row) => filters.every((each) => each(row))).slice(from, to + 1), error: h.error }),
        delete: () => ((removing = true), query),
        upsert: async (row: Row) => {
          if (!h.error && !h.wishes.some((each) => each.bgg_id === row.bgg_id && each.voter === row.voter)) h.wishes.push(row)
          return { error: h.error }
        },
        then: (resolve: (value: unknown) => unknown) => {
          const hit = (row: Row) => filters.every((each) => each(row))
          const data = rows().filter(hit)
          if (removing && !h.error) h.wishes = h.wishes.filter((row) => !hit(row))
          return Promise.resolve({ data, error: h.error }).then(resolve)
        },
      }
      return query
    },
  }),
}))

import { GET, POST } from "../routes/api/hub/wishes/route"
import { POST as COUNT } from "../routes/api/hub/search-terms/route"
import { BggUnavailable } from "./bgg"
import { loadSearches } from "./game-wishes"
import { setRateLimitStore } from "./rate-limit"
import { MemoryRateLimitStore } from "./rate-limiter"

const send = (body: unknown, route = POST, origin = "http://localhost") => route(new Request("http://localhost/api/hub/wishes", { method: "POST", body: JSON.stringify(body), headers: { origin, host: "localhost" } }))

beforeEach(() => {
  h.wishes = []
  h.terms = []
  h.error = null
  h.counted = []
  h.account = null
  h.entry.mockClear()
  setRateLimitStore(new MemoryRateLimitStore())
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("a wish", () => {
  it("is one a guest, with the name BoardGameGeek gives and never the key of the device", async () => {
    await send({ game: 7, on: true, key: KEY, name: "Mine" })
    await send({ game: 7, on: true, key: KEY })
    expect(h.wishes).toHaveLength(1)
    expect(h.wishes[0]).toMatchObject({ bgg_id: 7, name: "Dune", year: 2019, user_id: null, voter: expect.stringMatching(/^guest:[0-9a-f]{64}$/) })
    expect(JSON.stringify(h.wishes)).not.toContain(KEY)
    await send({ game: 7, on: false, key: KEY })
    expect(h.wishes).toEqual([])
  })

  it("counts once for somebody who signs in after, and goes whole when they take it back", async () => {
    await send({ game: 7, on: true, key: KEY })
    h.account = { id: ME }
    await send({ game: 7, on: true, key: KEY })
    expect(h.wishes.map(({ voter }) => voter)).toEqual([`member:${ME}`])
    expect(await (await GET(new Request("http://localhost/api/hub/wishes"))).json()).toEqual({ member: true, games: [7] })
    await send({ game: 7, on: false })
    expect(h.wishes).toEqual([])
  })

  it("is refused from another site, with no key for a guest, or for what is no game", async () => {
    expect((await send({ game: 7, on: true, key: KEY }, POST, "https://example.test")).status).toBe(403)
    for (const body of [{ game: 7, on: true }, { game: "7", on: true, key: KEY }, { game: 7, on: 1, key: KEY }, { game: 7, on: true, key: "me" }]) expect((await send(body)).status).toBe(400)
    h.entry.mockResolvedValueOnce(null)
    expect((await send({ game: 7, on: true, key: KEY })).status).toBe(404)
    h.entry.mockRejectedValueOnce(new BggUnavailable("down"))
    expect((await send({ game: 7, on: true, key: KEY })).status).toBe(503)
    expect(h.wishes).toEqual([])
  })

  it("is not available where the migration is not applied", async () => {
    h.error = { code: "PGRST205" }
    expect((await send({ game: 7, on: true, key: KEY })).status).toBe(503)
  })
})

describe("the words of a search", () => {
  it("are counted alone, with what they found", async () => {
    expect((await send({ text: " Dune ", found: "elsewhere", who: ME }, COUNT)).status).toBe(200)
    expect(h.counted).toEqual([["count_search", { p_term: "dune", p_found: "elsewhere" }]])
  })
  it("are dropped when they look like an address, and fail nobody without the migration", async () => {
    expect((await send({ text: "lia@example.test", found: "nothing" }, COUNT)).status).toBe(200)
    expect(h.counted).toEqual([])
    h.error = { code: "PGRST202" }
    expect((await send({ text: "dune", found: "nothing" }, COUNT)).status).toBe(200)
    expect((await send({ text: "dune", found: "?" }, COUNT)).status).toBe(400)
  })
})

describe("the gamemaster's page", () => {
  it("counts the people of a game without the hidden accounts, and adds the days of a term", async () => {
    const wish = (bgg_id: number, user_id: string | null, voter: string) => ({ bgg_id, user_id, voter, name: `Game ${bgg_id}`, year: null, created_at: "2027-01-02T00:00:00.000Z" })
    h.wishes = [wish(1, null, "a"), wish(2, null, "a"), wish(2, ME, "b"), wish(1, "hidden", "c"), { ...wish(1, null, "d"), created_at: "2026-01-01T00:00:00.000Z" }]
    h.terms = [
      { day: "2027-01-01", term: "dune", found: "nothing", searches: 2 },
      { day: "2027-01-01", term: "azul", found: "soon", searches: 4 },
      { day: "2027-01-02", term: "dune", found: "elsewhere", searches: 3 },
    ]
    const { wanted, terms } = await loadSearches(new Date("2027-01-01T00:00:00.000Z"), new Set(["hidden"]))
    expect(wanted.map(({ id, people, members }) => [id, people, members])).toEqual([[2, 2, 1], [1, 1, 0]])
    expect(terms).toEqual([{ term: "dune", found: "elsewhere", searches: 5 }, { term: "azul", found: "soon", searches: 4 }])
  })
})
