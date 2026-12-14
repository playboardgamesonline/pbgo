import { describe, expect, it } from "vitest"
import {
  mergeDirectory,
  directoryFacets,
  directoryHref,
  directoryQueryOf,
  directoryTotals,
  filterDirectory,
  pageLinks,
  pageOf,
  type DirectoryPlayer,
} from "./player-directory"

const player = (name: string, over: Partial<DirectoryPlayer> = {}): DirectoryPlayer => ({
  id: name,
  kind: "guest",
  name,
  profileUrl: null,
  memberId: null,
  country: null,
  firstSeen: 0,
  lastSeen: 0,
  tables: 0,
  played: [],
  ...over,
})

const LIST = [
  player("ItzWakeen#4841", {
    kind: "member",
    country: "PH",
    lastSeen: 30,
    firstSeen: 1,
    tables: 12,
    played: ["trio", "hanabi"],
  }),
  player("Honie", {
    country: "PH",
    lastSeen: 20,
    firstSeen: 5,
    tables: 4,
    played: ["trio"],
  }),
  player("Élodie", {
    country: "FR",
    lastSeen: 10,
    firstSeen: 9,
    tables: 20,
    played: ["courtisans"],
  }),
]

describe("directoryQueryOf", () => {
  it("reads the address and falls back to the defaults on anything else", () => {
    expect(
      directoryQueryOf({
        q: "  hon ",
        kind: "guest",
        game: "trio",
        country: "PH",
        sort: "games",
        page: "2",
      }),
    ).toEqual({
      q: "hon",
      kind: "guest",
      game: "trio",
      country: "PH",
      sort: "games",
      page: 2,
    })
    expect(
      directoryQueryOf({
        kind: "admin",
        game: "../x",
        country: "ph",
        sort: "x",
        page: "-3",
      }),
    ).toEqual({
      q: "",
      kind: "all",
      game: "",
      country: "",
      sort: "recent",
      page: 1,
    })
  })

  it("writes back only what differs from the defaults", () => {
    const q = directoryQueryOf({ kind: "member", page: "3" })
    expect(directoryHref("/gm/players", q)).toBe("/gm/players?kind=member&page=3")
    expect(directoryHref("/gm/players", q, { kind: "all", page: 1 })).toBe("/gm/players")
  })
})

describe("filterDirectory", () => {
  const all = directoryQueryOf({})
  it("keeps the latest seen first by default", () => {
    expect(filterDirectory(LIST, all).map((p) => p.name)).toEqual(["ItzWakeen#4841", "Honie", "Élodie"])
  })

  it("searches without accents or case, and filters by kind, game and country", () => {
    expect(filterDirectory(LIST, { ...all, q: "elo" }).map((p) => p.name)).toEqual(["Élodie"])
    expect(filterDirectory(LIST, { ...all, kind: "guest", country: "PH" }).map((p) => p.name)).toEqual(["Honie"])
    expect(filterDirectory(LIST, { ...all, game: "trio" })).toHaveLength(2)
  })

  it("sorts by games or by arrival", () => {
    expect(filterDirectory(LIST, { ...all, sort: "games" })[0]!.name).toBe("Élodie")
    expect(filterDirectory(LIST, { ...all, sort: "new" })[0]!.name).toBe("Élodie")
  })
})

describe("pages", () => {
  it("cuts a list in pages and brings a page back within it", () => {
    const list = Array.from({ length: 32 }, (_, i) => i)
    expect(pageOf(list, 3)).toEqual({ rows: [30, 31], page: 3, pages: 3 })
    expect(pageOf(list, 9).page).toBe(3)
    expect(pageOf([], 1)).toEqual({ rows: [], page: 1, pages: 1 })
  })

  it("offers the first, the last and the neighbours, with gaps", () => {
    expect(pageLinks(5, 10)).toEqual([1, null, 4, 5, 6, null, 10])
    expect(pageLinks(1, 2)).toEqual([1, 2])
  })
})

describe("totals and facets", () => {
  it("counts members and guests, with the share of guests", () => {
    expect(directoryTotals(LIST)).toEqual({
      players: 3,
      members: 1,
      guests: 2,
      guestShare: 67,
      since: 1,
    })
  })

  it("lists the countries and games, the most frequent first", () => {
    expect(directoryFacets(LIST)).toEqual({
      countries: [
        { key: "PH", n: 2 },
        { key: "FR", n: 1 },
      ],
      games: [
        { key: "trio", n: 2 },
        { key: "courtisans", n: 1 },
        { key: "hanabi", n: 1 },
      ],
    })
  })
})

describe("mergeDirectory", () => {
  it("puts together the people of one member and of one guest nickname", () => {
    const merged = mergeDirectory([
      player("Nira", { lastSeen: 5, firstSeen: 2, tables: 1, played: ["trio"], country: "PH" }),
      player("nira", { lastSeen: 9, firstSeen: 7, tables: 2, played: ["hanabi"] }),
      player("Nira#9148", { kind: "member", memberId: "m1", lastSeen: 3, tables: 1 }),
      player("Nira#9148", { kind: "member", memberId: "m1", lastSeen: 4, tables: 1, profileUrl: "/player/Nira-9148" }),
    ])
    expect(merged).toHaveLength(2)
    expect(merged[0]).toMatchObject({ name: "nira", firstSeen: 2, lastSeen: 9, tables: 3, played: ["trio", "hanabi"], country: "PH" })
    expect(merged[1]).toMatchObject({ tables: 2, profileUrl: "/player/Nira-9148" })
  })
})
