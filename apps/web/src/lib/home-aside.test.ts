import { describe, expect, it } from "vitest"
import { demoTables } from "./demo-data"
import { ARTICLE_LINES, DEMO_ARTICLE, demoTournaments, fitAside, HOME_TABLES, HOME_TOURNAMENTS, openTournaments, PAGER_DOTS_ROOM, perPageFor, ROW_GAP, ROWS_MAX, settle, type AsideGame } from "./home-aside"

const game = (slug: string): AsideGame => ({ slug, name: slug.toUpperCase() })
const tournament = (id: string, startsAt: string, status: "upcoming" | "live" | "finished" = "upcoming") => ({ id, name: id, status, startsAt, places: 16, registered: 4 })

describe("the open tournaments of the home", () => {
  it("are the ones that can still be signed up to, the ones that start first, each with its game", () => {
    const list = openTournaments([
      { game: game("a"), tournaments: [tournament("a-late", "2026-12-02T18:00:00.000Z"), tournament("a-live", "2026-11-01T18:00:00.000Z", "live")] },
      { game: game("b"), tournaments: [tournament("b-soon", "2026-11-20T18:00:00.000Z"), tournament("b-done", "2026-10-01T18:00:00.000Z", "finished")] },
    ])
    expect(list.map((entry) => entry.id)).toEqual(["b-soon", "a-late"])
    expect(list.map((entry) => entry.game.slug)).toEqual(["b", "a"])
  })

  it("are no more than the home lists", () => {
    const many = Array.from({ length: HOME_TOURNAMENTS + 3 }, (_, index) => tournament(`t${String(index).padStart(2, "0")}`, `2026-12-${String(index + 1).padStart(2, "0")}T18:00:00.000Z`))
    expect(openTournaments([{ game: game("a"), tournaments: many }])).toHaveLength(HOME_TOURNAMENTS)
    expect(openTournaments([{ game: game("a"), tournaments: many }])[0]!.id).toBe("t00")
  })

  it("are none when no game has one: the home says so", () => {
    expect(openTournaments([])).toEqual([])
    expect(openTournaments([{ game: game("a"), tournaments: [] }])).toEqual([])
  })

  it("keep the order of the ids when two start together, so the list never shuffles", () => {
    const list = openTournaments([{ game: game("a"), tournaments: [tournament("z", "2026-12-01T18:00:00.000Z"), tournament("m", "2026-12-01T18:00:00.000Z")] }])
    expect(list.map((entry) => entry.id)).toEqual(["m", "z"])
  })
})


describe("what the demo account shows in the column", () => {
  const now = new Date("2026-11-16T10:30:00.000Z")

  it("has an article that leads to a page of the hub, its summary cut after three lines", () => {
    expect(DEMO_ARTICLE.title).not.toBe("")
    expect(DEMO_ARTICLE.summary).not.toBe("")
    expect(DEMO_ARTICLE.href.startsWith("/")).toBe(true)
    expect(ARTICLE_LINES).toBe(3)
  })

  it("has as many tournaments as a page shows, one after the other on the games it has in turn, in the days to come, on the hour", () => {
    const list = demoTournaments([game("a"), game("b"), game("c")], now)
    expect(list).toHaveLength(ROWS_MAX)
    expect(list.map((entry) => entry.game.slug)).toEqual(["a", "b", "c", "a"])
    expect(new Set(list.map((entry) => entry.id)).size).toBe(ROWS_MAX)
    for (const entry of list) {
      expect(Date.parse(entry.startsAt)).toBeGreaterThan(now.getTime())
      expect(entry.startsAt).toMatch(/T\d\d:00:00\.000Z$/)
      expect(entry.status).toBe("upcoming")
    }
  })

  it("has one tournament that is full and the others that are not, in the order the home lists them", () => {
    const list = demoTournaments([game("a"), game("b")], now)
    expect(list.filter((entry) => entry.registered >= entry.places)).toHaveLength(1)
    expect(openTournaments(list.map((entry) => ({ game: entry.game, tournaments: [entry] }))).map((entry) => entry.id)).toEqual(list.map((entry) => entry.id))
  })

  it("has as many open tables as a page shows, on the games in turn, a table that is full being one the member cannot join", () => {
    const list = demoTables([game("a"), game("b")])
    expect(list).toHaveLength(HOME_TABLES)
    expect(list.map((table) => table.game.slug)).toEqual(["a", "b", "a", "b"])
    expect(new Set(list.map((table) => table.id)).size).toBe(HOME_TABLES)
    for (const table of list) {
      expect(table.id).toBe(`${table.game.slug}:${table.code}`)
      expect(table.seated.length).toBeGreaterThan(0)
      expect(table.seated.length).toBeLessThanOrEqual(table.seats)
      expect(table.joinable).toBe(table.seated.length < table.seats)
      expect(table.host).toBe(table.seated[0]!.name)
    }
    expect(list.some((table) => table.mode === "ranked")).toBe(true)
    expect(list.some((table) => !table.joinable)).toBe(true)
  })

  it("has no tournament and no table when the member has no game", () => {
    expect(demoTournaments([], now)).toEqual([])
    expect(demoTables([])).toEqual([])
  })

  it("reads no more than a page shows", () => {
    expect(HOME_TOURNAMENTS).toBe(ROWS_MAX)
    expect(HOME_TABLES).toBe(ROWS_MAX)
  })
})

describe("how many rows a page of the lists holds", () => {
  it("is as many as fit the height with the space between the rows, four at the most", () => {
    expect(ROWS_MAX).toBe(4)
    expect(perPageFor(104 * 4 + ROW_GAP * 3, 104)).toBe(4)
    expect(perPageFor(104 * 4 + ROW_GAP * 3 - 1, 104)).toBe(3)
    expect(perPageFor(104 * 3 + ROW_GAP * 2, 104)).toBe(3)
    expect(perPageFor(104 * 3 + ROW_GAP * 2 - 1, 104)).toBe(2)
    expect(perPageFor(104 * 2 + ROW_GAP, 104)).toBe(2)
    expect(perPageFor(104 * 2 + ROW_GAP - 1, 104)).toBe(1)
    expect(perPageFor(2000, 104)).toBe(ROWS_MAX)
  })

  it("is never fewer than one, however little height there is", () => {
    expect(perPageFor(30, 104)).toBe(1)
    expect(perPageFor(104, 124)).toBe(1)
  })

  it("is the most while nothing is known: a column not laid out, a row not drawn", () => {
    expect(perPageFor(0, 104)).toBe(ROWS_MAX)
    expect(perPageFor(-5, 104)).toBe(ROWS_MAX)
    expect(perPageFor(400, 0)).toBe(ROWS_MAX)
    expect(perPageFor(Number.NaN, 104)).toBe(ROWS_MAX)
  })

  it("counts the rows in what the block leaves under its dots", () => {
    expect(fitAside({ area: 104 * 2 + ROW_GAP + PAGER_DOTS_ROOM, rowHeight: 104 })).toBe(2)
    expect(fitAside({ area: 104 * 2 + ROW_GAP + PAGER_DOTS_ROOM - 1, rowHeight: 104 })).toBe(1)
    expect(fitAside({ area: 0, rowHeight: 0 })).toBe(ROWS_MAX)
  })

  it("keeps its last answer while the room is within a margin of it, so that a window on a threshold does not make the rows come and go", () => {
    const four = 104 * 4 + ROW_GAP * 3 + PAGER_DOTS_ROOM
    for (let delta = -0.2; delta <= 0.2; delta += 0.01) expect(fitAside({ area: four + delta, rowHeight: 104 }, 4)).toBe(4)
  })
})

describe("settle", () => {
  it("is the whole part where there is no answer to keep", () => {
    expect(settle(undefined, 4.9, 0.25)).toBe(4)
    expect(settle(undefined, 0.2, 0.25)).toBe(0)
  })

  it("keeps the answer while the room is within the margin of it, over or under", () => {
    expect(settle(4, 4, 0.25)).toBe(4)
    expect(settle(4, 4.99, 0.25)).toBe(4)
    expect(settle(4, 5.2, 0.25)).toBe(4) // five fit, but not by a margin
    expect(settle(4, 3.8, 0.25)).toBe(4) // four do not quite fit, but by less than the margin
  })

  it("changes when the room is clearly more or less", () => {
    expect(settle(4, 5.25, 0.25)).toBe(5)
    expect(settle(4, 7.6, 0.25)).toBe(7)
    expect(settle(4, 3.7, 0.25)).toBe(3)
    expect(settle(4, 1.2, 0.25)).toBe(1)
  })

  it("does not undo a growth because the next measure of the room is a little lower, as it is when the article has grown", () => {
    for (let room = 5.25; room < 12; room += 0.01) {
      const grown = settle(4, room, 0.25)
      expect(grown).toBeGreaterThan(4)
      // the same room measured again a margin and a half lower, which is what a measure does that is off by up to twice the margin
      expect(settle(grown, room - 0.5, 0.25)).toBeGreaterThanOrEqual(grown)
    }
  })
})
