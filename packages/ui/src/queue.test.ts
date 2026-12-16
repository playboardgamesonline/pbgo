import { describe, expect, it } from "vitest"
import { QUEUE_EXPANSIONS_MAX, QUEUE_MAX_AGE_MS, QUEUE_MAX_GAMES, QUEUE_MAX_TABLES, QUEUE_MODE_HINTS, QUEUE_MODE_LABELS, QUEUE_MODES, parseCriteria, parseCriteriaOf, isLongWait, parseQueue, queueEstimate, queueGamesLabel, queueProgress, waitLabel, queueSeconds, queueTime } from "./queue"

const NOW = Date.parse("2026-11-02T18:00:00Z")

describe("queueSeconds", () => {
  it("is the whole seconds waited", () => {
    expect(queueSeconds({ since: NOW }, NOW)).toBe(0)
    expect(queueSeconds({ since: NOW - 12_000 }, NOW)).toBe(12)
    expect(queueSeconds({ since: NOW - 12_999 }, NOW)).toBe(12)
  })

  it("is never negative: a clock that moved back does not count down", () => {
    expect(queueSeconds({ since: NOW + 5_000 }, NOW)).toBe(0)
  })
})

describe("queueTime", () => {
  it.each([
    [0, "0:00"],
    [9, "0:09"],
    [12, "0:12"],
    [60, "1:00"],
    [65, "1:05"],
    [754, "12:34"],
    [3599, "59:59"],
    [3600, "1:00:00"],
    [3723, "1:02:03"],
    [36_000, "10:00:00"],
  ])("writes %s seconds as %s", (seconds, text) => {
    expect(queueTime(seconds)).toBe(text)
  })

  it("keeps whole seconds and never writes less than nothing", () => {
    expect(queueTime(12.9)).toBe("0:12")
    expect(queueTime(-4)).toBe("0:00")
  })
})

describe("modes", () => {
  it("are ranked, then normal, each with a name", () => {
    expect(QUEUE_MODES).toEqual(["ranked", "normal"])
    expect(QUEUE_MODES.map((mode) => QUEUE_MODE_LABELS[mode])).toEqual(["Ranked", "Normal"])
  })

  it("each say what they are in a line: ranked counts for the rank and has no helpers", () => {
    expect(QUEUE_MODES.map((mode) => QUEUE_MODE_HINTS[mode])).toEqual(["Counts for your rank. No helpers.", "Doesn't change your rank."])
  })
})

describe("queueGamesLabel", () => {
  const names = (...list: string[]) => list.map((name) => ({ name }))

  it.each([
    [[], ""],
    [["Courtisans"], "Courtisans"],
    [["Courtisans", "Flip 7"], "Courtisans and Flip 7"],
    [["Courtisans", "Flip 7", "Skull King"], "Courtisans, Flip 7 and Skull King"],
    [["Courtisans", "Flip 7", "Skull King", "Hanabi"], "Courtisans, Flip 7 and 2 more"],
    [["A", "B", "C", "D", "E", "F"], "A, B and 4 more"],
  ])("says %j as %j", (list, text) => {
    expect(queueGamesLabel(names(...list))).toBe(text)
  })
})

describe("queueProgress", () => {
  const table = (players: number, seats: number, status: "lobby" | "starting" | "playing" = "lobby") => ({ game: "courtisans", code: `T${players}${seats}${status}`, status, players, seats })

  it("is the players and the seats of the table that is the nearest to beginning", () => {
    expect(queueProgress({ tables: [table(1, 4), table(2, 3), table(1, 2)] })).toEqual({ players: 2, seats: 3 })
    expect(queueProgress({ tables: [table(1, 3)] })).toEqual({ players: 1, seats: 3 })
  })

  it("is nothing while there is no table, or only tables that have begun", () => {
    expect(queueProgress({})).toBeNull()
    expect(queueProgress({ tables: [] })).toBeNull()
    expect(queueProgress({ tables: [table(3, 3, "starting"), table(2, 2, "playing")] })).toBeNull()
  })

  it("does not divide by nothing", () => {
    expect(queueProgress({ tables: [table(0, 0)] })).toEqual({ players: 0, seats: 0 })
  })
})

describe("parseQueue", () => {
  const stored = {
    games: [
      { slug: "courtisans", name: "Courtisans" },
      { slug: "flip-7", name: "Flip 7" },
    ],
    mode: "ranked",
    since: NOW - 30_000,
  }

  it("reads a queue as it was kept", () => {
    expect(parseQueue(stored, NOW)).toEqual(stored)
    expect(parseQueue(JSON.parse(JSON.stringify(stored)), NOW)).toEqual(stored)
    expect(parseQueue({ ...stored, mode: "normal" }, NOW)?.mode).toBe("normal")
  })

  it("keeps nothing but the games' slug and name, the mode and the start", () => {
    const read = parseQueue({ ...stored, token: "secret", games: [{ slug: "courtisans", name: "Courtisans", rank: 4 }] }, NOW)
    expect(read).toEqual({ games: [{ slug: "courtisans", name: "Courtisans" }], mode: "ranked", since: stored.since })
  })

  it.each([
    ["nothing", null],
    ["a text", "courtisans"],
    ["a list", [stored]],
    ["the first version's queue, of one game with no mode", { slug: "courtisans", name: "Courtisans", since: NOW - 30_000 }],
    ["no games", { ...stored, games: undefined }],
    ["games that are no list", { ...stored, games: "courtisans" }],
    ["an empty list of games", { ...stored, games: [] }],
    ["a game that is no record", { ...stored, games: ["courtisans"] }],
    ["a game with no slug", { ...stored, games: [{ name: "Courtisans" }] }],
    ["an empty slug", { ...stored, games: [{ slug: "  ", name: "Courtisans" }] }],
    ["a slug that is not a text", { ...stored, games: [{ slug: 4, name: "Courtisans" }] }],
    ["a slug with a control character", { ...stored, games: [{ slug: "court\u001bisans", name: "Courtisans" }] }],
    ["a name that is too long", { ...stored, games: [{ slug: "courtisans", name: "x".repeat(81) }] }],
    ["no name", { ...stored, games: [{ slug: "courtisans", name: "" }] }],
    ["a game that is listed twice", { ...stored, games: [stored.games[0], stored.games[0]] }],
    ["more games than there can be", { ...stored, games: Array.from({ length: QUEUE_MAX_GAMES + 1 }, (_, index) => ({ slug: `game-${index}`, name: `Game ${index}` })) }],
    ["no mode", { ...stored, mode: undefined }],
    ["a mode that is not one", { ...stored, mode: "casual" }],
    ["a start that is not a number", { ...stored, since: "yesterday" }],
    ["a start that is not finite", { ...stored, since: Number.POSITIVE_INFINITY }],
    ["a start that has not happened", { ...stored, since: NOW + 3_600_000 }],
    ["a start older than the queue is believed", { ...stored, since: NOW - QUEUE_MAX_AGE_MS - 1 }],
  ])("is no queue: %s", (_label, raw) => {
    expect(parseQueue(raw, NOW)).toBeNull()
  })

  it("reads the tables the search has sat the visitor at", () => {
    const tables = [
      { game: "courtisans", code: "ABC234", status: "lobby", players: 2, seats: 4 },
      { game: "flip-7", code: "XYZ789", status: "starting", players: 3, seats: 3 },
    ]
    expect(parseQueue({ ...stored, tables }, NOW)).toEqual({ ...stored, tables })
  })

  it("keeps the queue and leaves out tables that are not valid, which the next answer fills again", () => {
    const table = { game: "courtisans", code: "ABC234", status: "lobby", players: 2, seats: 4 }
    for (const tables of ["ABC234", [3], [{ ...table, status: "over" }], [{ ...table, players: -1 }], [{ ...table, seats: 2.5 }], [{ ...table, code: "ABCDEFGHIJKLM" }], [{ ...table, game: "" }], [table, { ...table, players: "2" }]]) {
      expect(parseQueue({ ...stored, tables }, NOW)).toEqual(stored)
    }
    expect(parseQueue({ ...stored, tables: Array.from({ length: QUEUE_MAX_TABLES + 1 }, () => table) }, NOW)).toEqual(stored)
    expect(parseQueue({ ...stored, tables: [] }, NOW)).toEqual(stored)
  })

  it("keeps nothing but what a table of a search is", () => {
    const read = parseQueue({ ...stored, tables: [{ game: "courtisans", code: "ABC234", status: "lobby", players: 1, seats: 3, hostId: "secret" }] }, NOW)
    expect(read?.tables).toEqual([{ game: "courtisans", code: "ABC234", status: "lobby", players: 1, seats: 3 }])
  })

  it("takes the most games there can be, a start a moment ahead of the clock (two clocks never agree) and one just inside the age", () => {
    expect(parseQueue({ ...stored, games: Array.from({ length: QUEUE_MAX_GAMES }, (_, index) => ({ slug: `game-${index}`, name: `Game ${index}` })) }, NOW)).not.toBeNull()
    expect(parseQueue({ ...stored, since: NOW + 30_000 }, NOW)).not.toBeNull()
    expect(parseQueue({ ...stored, since: NOW - QUEUE_MAX_AGE_MS }, NOW)).not.toBeNull()
  })
})

describe("parseCriteria", () => {
  it("reads a speed that a lobby offers and expansions that are slugs, each listed once", () => {
    expect(parseCriteria({ pace: "fast", expansions: ["diplomats", "queens", "diplomats"] })).toEqual({ pace: "fast", expansions: ["diplomats", "queens"] })
    expect(parseCriteria({ pace: "none" })).toEqual({ pace: "none" })
    expect(parseCriteria({ expansions: [] })).toEqual({ expansions: [] })
    expect(parseCriteria({})).toEqual({})
    expect(parseCriteria({ maxPlayers: 4 })).toEqual({ maxPlayers: 4 })
    expect(parseCriteria({ pace: "fast", maxPlayers: 12 })).toEqual({ pace: "fast", maxPlayers: 12 })
  })

  it("leaves out a key that is not one of ours", () => {
    expect(parseCriteria({ pace: "slow", cheat: true })).toEqual({ pace: "slow" })
  })

  it("is nothing for a number of players that no table has: none, a fraction, over twelve, or not a number", () => {
    for (const maxPlayers of [0, -2, 2.5, 13, "3", null, Number.NaN, Number.POSITIVE_INFINITY]) expect(parseCriteria({ maxPlayers })).toBeNull()
  })

  it("is nothing for what is not criteria: another speed, a list that is not slugs, too many expansions", () => {
    for (const raw of [null, undefined, "fast", [], { pace: "async" }, { pace: 3 }, { expansions: "queens" }, { expansions: ["Not a slug"] }, { expansions: [3] }, { expansions: Array.from({ length: QUEUE_EXPANSIONS_MAX + 1 }, (_, index) => `x-${index}`) }]) {
      expect(parseCriteria(raw)).toBeNull()
    }
  })
})

describe("parseCriteriaOf", () => {
  it("is nothing asked when nothing is given", () => {
    expect(parseCriteriaOf(undefined, ["a"])).toEqual({})
    expect(parseCriteriaOf(null, ["a"])).toEqual({})
    expect(parseCriteriaOf({}, ["a"])).toEqual({})
  })

  it("keeps what is asked of each game, and nothing for a game that asks for the usual speed and no expansion", () => {
    expect(parseCriteriaOf({ a: { pace: "fast" }, b: { pace: "normal", expansions: [] }, c: { expansions: ["x"] } }, ["a", "b", "c"])).toEqual({ a: { pace: "fast" }, c: { expansions: ["x"] } })
    // The most players is kept whenever it is given: the page sends it only when it is under the game's most
    expect(parseCriteriaOf({ a: { maxPlayers: 3 }, b: { pace: "normal" } }, ["a", "b"])).toEqual({ a: { maxPlayers: 3 } })
  })

  it("is nothing when it asks of a game that is not in the search, or when a game's criteria are not criteria", () => {
    expect(parseCriteriaOf({ z: { pace: "fast" } }, ["a"])).toBeNull()
    expect(parseCriteriaOf({ a: { pace: "async" } }, ["a"])).toBeNull()
    expect(parseCriteriaOf([], ["a"])).toBeNull()
    expect(parseCriteriaOf("fast", ["a"])).toBeNull()
  })
})

describe("parseQueue, what the search asks", () => {
  const raw = { games: [{ slug: "courtisans", name: "Courtisans" }, { slug: "flip-7", name: "Flip 7" }], mode: "normal", since: NOW - 1000 }

  it("reads back what the search asked of each game", () => {
    const queue = parseQueue({ ...raw, criteria: { courtisans: { pace: "slow", expansions: ["diplomats"] } } }, NOW)
    expect(queue?.criteria).toEqual({ courtisans: { pace: "slow", expansions: ["diplomats"] } })
  })

  it("goes on with the usual when what it kept is not criteria, or is for a game that is not in the search", () => {
    for (const criteria of [{ courtisans: { pace: "async" } }, { other: { pace: "fast" } }, "fast", []]) {
      const queue = parseQueue({ ...raw, criteria }, NOW)
      expect(queue).not.toBeNull()
      expect(queue).not.toHaveProperty("criteria")
    }
    expect(parseQueue(raw, NOW)).not.toHaveProperty("criteria")
  })
})

describe("queueEstimate", () => {
  const lobby = (game: string, wait?: number | null) => ({ game, code: "ABC123", status: "lobby" as const, players: 1, seats: 2, ...(wait !== undefined ? { wait } : {}) })

  it("is the table that should fill first, with its estimate", () => {
    expect(queueEstimate({ tables: [lobby("a", 600), lobby("b", 120), lobby("c", null)] })).toMatchObject({ table: { game: "b" }, seconds: 120 })
  })

  it("has no number when nobody looked for the games lately, and is null before the server said anything", () => {
    expect(queueEstimate({ tables: [lobby("a", null)] })).toMatchObject({ seconds: null })
    expect(queueEstimate({ tables: [lobby("a")] })).toBeNull()
    expect(queueEstimate({})).toBeNull()
  })
})

describe("waitLabel", () => {
  it("says an order of magnitude", () => {
    expect(waitLabel(20)).toBe("under a minute")
    expect(waitLabel(4 * 60 + 10)).toBe("about 4 min")
    expect(waitLabel(23 * 60)).toBe("about 25 min")
    expect(waitLabel(2 * 60 * 60 + 100)).toBe("about 2 h")
    expect(waitLabel(3 * 24 * 60 * 60)).toBe("more than a day")
    expect(waitLabel(null)).toBe("unknown")
  })
})

describe("isLongWait", () => {
  it("is long from three minutes estimated or waited, and when there is no estimate to give", () => {
    expect(isLongWait({ seconds: 60 }, 10)).toBe(false)
    expect(isLongWait({ seconds: 600 }, 0)).toBe(true)
    expect(isLongWait({ seconds: 60 }, 200)).toBe(true)
    expect(isLongWait({ seconds: null }, 0)).toBe(true)
    expect(isLongWait(null, 500)).toBe(false)
  })
})

describe("parseQueue, the estimate of a table", () => {
  const base = { games: [{ slug: "courtisans", name: "Courtisans" }], mode: "normal", since: 1_000 }
  it("keeps an estimate that is a number of seconds or null, and drops one that is not", () => {
    const table = { game: "courtisans", code: "ABC123", status: "lobby", players: 1, seats: 2 }
    expect(parseQueue({ ...base, tables: [{ ...table, wait: 300 }] }, 2_000)?.tables?.[0]?.wait).toBe(300)
    expect(parseQueue({ ...base, tables: [{ ...table, wait: null }] }, 2_000)?.tables?.[0]?.wait).toBeNull()
    expect(parseQueue({ ...base, tables: [{ ...table, wait: "soon" }] }, 2_000)?.tables?.[0]).not.toHaveProperty("wait")
  })
})
