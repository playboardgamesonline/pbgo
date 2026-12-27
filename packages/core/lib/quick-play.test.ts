import { describe, expect, it } from "vitest"
import { estimateWait, isOlder, lobbyKey, matchesWanted, olderLobby, openingSettings, parseCancelRequest, parsePlayRequest, rankLobbies, searchSeats, seated, SEARCH_MAX_GAMES, settleOwn, USUAL_WANTED, wantedMaxSeats, wantedPace, type Choice, type Lobby, type Wanted } from "./quick-play"
import { RANK_GAP_STEP_MS, type TableSettings } from "./table-settings"

const NOW = Date.parse("2026-01-01T12:00:00.000Z")
const ago = (ms: number) => new Date(NOW - ms).toISOString()

describe("parsePlayRequest", () => {
  it("reads the games, the mode, the nickname and the picture", () => {
    expect(parsePlayRequest({ games: ["courtisans", "flip-7"], mode: "normal", nickname: "Ann", avatar: "fox" })).toEqual({ games: ["courtisans", "flip-7"], mode: "normal", nickname: "Ann", avatar: "fox", poll: false, waited: undefined })
  })

  it("lists a game once", () => {
    expect(parsePlayRequest({ games: ["a", "b", "a"], mode: "ranked" })?.games).toEqual(["a", "b"])
  })

  it("says whether it is one of the calls that keep a search alive, and how long the visitor has waited", () => {
    expect(parsePlayRequest({ games: ["a"], mode: "normal", poll: true, waited: 12.9 })).toMatchObject({ poll: true, waited: 12 })
    // Only `true` is a poll
    expect(parsePlayRequest({ games: ["a"], mode: "normal", poll: "yes" })?.poll).toBe(false)
  })

  it("keeps the wait to what a day holds, never negative, and drops what is not a number", () => {
    expect(parsePlayRequest({ games: ["a"], mode: "normal", waited: -5 })?.waited).toBe(0)
    expect(parsePlayRequest({ games: ["a"], mode: "normal", waited: 10 ** 9 })?.waited).toBe(86_400)
    for (const waited of ["12", null, Number.NaN, Number.POSITIVE_INFINITY, {}]) expect(parsePlayRequest({ games: ["a"], mode: "normal", waited })?.waited).toBeUndefined()
  })

  it("is nothing for anything that is not a search", () => {
    for (const raw of [null, undefined, "play", 3, [], {}, { games: [], mode: "normal" }, { games: "a", mode: "normal" }, { games: ["a"] }, { games: ["a"], mode: "casual" }]) expect(parsePlayRequest(raw)).toBeNull()
  })

  it("refuses a game that is not a slug", () => {
    for (const game of ["", "Courtisans", "a b", "../x", "-a", 3, null, "a".repeat(65)]) expect(parsePlayRequest({ games: ["ok", game], mode: "normal" })).toBeNull()
  })

  it("takes the most games a search holds and no more, five, as nine is the most players at a table", () => {
    expect(SEARCH_MAX_GAMES).toBe(6)
    const games = Array.from({ length: SEARCH_MAX_GAMES }, (_, index) => `game-${index}`)
    expect(parsePlayRequest({ games, mode: "normal" })?.games).toHaveLength(SEARCH_MAX_GAMES)
    expect(parsePlayRequest({ games: [...games, "one-more"], mode: "normal" })).toBeNull()
  })
})

describe("parseCancelRequest", () => {
  it("reads the tables a visitor stops looking at, and how they were looking", () => {
    expect(parseCancelRequest({ tables: [{ game: "courtisans", code: "ABC234" }], mode: "ranked", waited: 30 })).toEqual({ tables: [{ game: "courtisans", code: "ABC234" }], mode: "ranked", waited: 30 })
    expect(parseCancelRequest({ tables: [] })).toEqual({ tables: [], mode: undefined, waited: undefined })
  })

  it("is nothing for anything that is not a list of tables", () => {
    for (const raw of [null, [], {}, { tables: "ABC234" }, { tables: [{ game: "a" }] }, { tables: [{ game: "A b", code: "ABC234" }] }, { tables: [{ game: "a", code: "" }] }, { tables: [{ game: "a", code: "ABCDEFGHIJKLM" }] }, { tables: [3] }]) {
      expect(parseCancelRequest(raw)).toBeNull()
    }
  })

  it("holds no more tables than a search can have", () => {
    const tables = Array.from({ length: SEARCH_MAX_GAMES + 1 }, (_, index) => ({ game: `g${index}`, code: "ABC234" }))
    expect(parseCancelRequest({ tables })).toBeNull()
  })
})

describe("openingSettings", () => {
  it("opens a normal table public, at the usual speed, for the game's least players, so that it begins as soon as the game can be played", () => {
    expect(openingSettings("normal", { min: 2, max: 4 }, "Gold")).toEqual({ visibility: "public", pace: "normal", seats: 2 })
    expect(openingSettings("normal", { min: 3, max: 8 }, "Gold").seats).toBe(3)
  })

  it("marks a ranked table and keeps the tier of the member who opens it", () => {
    expect(openingSettings("ranked", { min: 2, max: 6 }, "Silver")).toEqual({ visibility: "public", pace: "normal", seats: 2, ranked: true, anchor: "Silver" })
  })

  it("keeps the seats under the most players the search accepts, and never under the game's least", () => {
    expect(openingSettings("normal", { min: 2, max: 6 }, "Gold", "normal", 3).seats).toBe(2)
    expect(openingSettings("normal", { min: 3, max: 6 }, "Gold", "normal", 8).seats).toBe(3)
    expect(openingSettings("normal", { min: 2, max: 6 }, "Gold", "normal", 1).seats).toBe(2)
    expect(openingSettings("ranked", { min: 2, max: 6 }, "Silver", "normal", 2)).toMatchObject({ seats: 2, ranked: true })
  })

  it("opens a normal table at the speed the search asks, and a ranked one always at the usual speed", () => {
    expect(openingSettings("normal", { min: 2, max: 4 }, "Gold", "fast").pace).toBe("fast")
    expect(openingSettings("normal", { min: 2, max: 4 }, "Gold", "none").pace).toBe("none")
    expect(openingSettings("ranked", { min: 2, max: 4 }, "Gold", "fast").pace).toBe("normal")
  })
})

describe("searchSeats", () => {
  it("is the game's least players, never under two nor over the most", () => {
    expect(searchSeats(2, 5)).toBe(2)
    expect(searchSeats(3, 8)).toBe(3)
    expect(searchSeats(1, 4)).toBe(2)
    expect(searchSeats(1, 1)).toBe(1)
    expect(searchSeats(4, 4)).toBe(4)
  })
})

describe("estimateWait", () => {
  it("spreads the tables opened in the window over it, once for each seat still free", () => {
    // 14 tables in a week: one every 12 hours
    expect(estimateWait(1, 14)).toBe(12 * 60 * 60)
    expect(estimateWait(2, 14)).toBe(24 * 60 * 60)
    // 2016 in a week: one every 5 minutes
    expect(estimateWait(1, 2016)).toBe(5 * 60)
  })

  it("is 0 for a full table and null when nobody opened one in the window", () => {
    expect(estimateWait(0, 3)).toBe(0)
    expect(estimateWait(1, 0)).toBeNull()
  })

  it("never says more than a week", () => {
    expect(estimateWait(5, 1)).toBe(7 * 24 * 60 * 60)
  })
})

describe("parsePlayRequest, what a search asks of the tables", () => {
  it("reads the speed and the expansions asked of each game, for the games that are in the search", () => {
    const criteria = { courtisans: { pace: "fast", expansions: ["diplomats", "diplomats", "queens"] }, "flip-7": { expansions: ["deluxe"] } }
    expect(parsePlayRequest({ games: ["courtisans", "flip-7"], mode: "normal", criteria })?.criteria).toEqual({ courtisans: { pace: "fast", expansions: ["diplomats", "queens"] }, "flip-7": { expansions: ["deluxe"] } })
  })

  it("keeps nothing for a game that asks for the usual speed and no expansion, and has no criteria at all then", () => {
    const asked = parsePlayRequest({ games: ["courtisans"], mode: "normal", criteria: { courtisans: { pace: "normal", expansions: [] } } })
    expect(asked).not.toBeNull()
    expect(asked).not.toHaveProperty("criteria")
    expect(parsePlayRequest({ games: ["courtisans"], mode: "normal" })).not.toHaveProperty("criteria")
    expect(parsePlayRequest({ games: ["courtisans"], mode: "normal", criteria: null })).not.toHaveProperty("criteria")
  })

  it("refuses what is asked of a game that is not in the search, a speed a lobby does not offer, and expansions that are not slugs", () => {
    for (const criteria of [{ flip7: { pace: "fast" } }, { courtisans: { pace: "async" } }, { courtisans: { pace: 3 } }, { courtisans: { expansions: ["Not A Slug"] } }, { courtisans: { expansions: "diplomats" } }, { courtisans: "fast" }, [], "fast"]) {
      expect(parsePlayRequest({ games: ["courtisans"], mode: "normal", criteria })).toBeNull()
    }
  })

  it("takes the most expansions a game has and no more", () => {
    const many = Array.from({ length: 21 }, (_, index) => `x-${index}`)
    expect(parsePlayRequest({ games: ["a"], mode: "normal", criteria: { a: { expansions: many.slice(0, 20) } } })?.criteria?.a?.expansions).toHaveLength(20)
    expect(parsePlayRequest({ games: ["a"], mode: "normal", criteria: { a: { expansions: many } } })).toBeNull()
  })
})

describe("what a search wants of the tables of a game", () => {
  it("is the speed it asks, the usual one when it asks none, and the usual one for a ranked search whatever it asks", () => {
    expect(wantedPace("normal", { pace: "slow" })).toBe("slow")
    expect(wantedPace("normal", undefined)).toBe("normal")
    expect(wantedPace("normal", { expansions: ["a"] })).toBe("normal")
    expect(wantedPace("ranked", { pace: "fast" })).toBe("normal")
  })

  it("asks for the most players a search accepts, or nothing", () => {
    expect(wantedMaxSeats({ maxPlayers: 3 })).toBe(3)
    expect(wantedMaxSeats({ pace: "fast" })).toBeUndefined()
    expect(wantedMaxSeats(undefined)).toBeUndefined()
  })

  const wanted = (over: Partial<Wanted> = {}): Wanted => ({ pace: "normal", offered: ["diplomats", "queens"], expansions: ["diplomats"], ...over })
  const table = (options: Record<string, unknown> | undefined, pace?: TableSettings["pace"]) => ({ settings: { visibility: "public", ...(pace ? { pace } : {}) } as TableSettings, options })

  it("is met by a table played at that speed with exactly those expansions of the game on", () => {
    expect(matchesWanted(table({ diplomats: true, queens: false }, "normal"), wanted())).toBe(true)
    // An expansion that was never set is off, and a table that kept no speed is played at the usual one
    expect(matchesWanted(table({ diplomats: true }), wanted())).toBe(true)
  })

  it("is not met by a table with an expansion more or less than it wants, nor by one played at another speed", () => {
    expect(matchesWanted(table({ diplomats: true, queens: true }), wanted())).toBe(false)
    expect(matchesWanted(table({ queens: true }), wanted())).toBe(false)
    expect(matchesWanted(table({}), wanted())).toBe(false)
    expect(matchesWanted(table({ diplomats: true }, "fast"), wanted())).toBe(false)
    expect(matchesWanted(table({ diplomats: true }, "fast"), wanted({ pace: "fast" }))).toBe(true)
  })

  it("is not met by a table set for more seats than the most it accepts, and a table that kept no seats has the game's most", () => {
    const seats = (count: number | undefined) => ({ settings: { visibility: "public", ...(count !== undefined ? { seats: count } : {}) } as TableSettings, options: { diplomats: true } })
    const limit = wanted({ maxSeats: 3 })
    expect(matchesWanted(seats(2), limit, 6)).toBe(true)
    expect(matchesWanted(seats(3), limit, 6)).toBe(true)
    expect(matchesWanted(seats(4), limit, 6)).toBe(false)
    expect(matchesWanted(seats(undefined), limit, 6)).toBe(false)
    expect(matchesWanted(seats(undefined), limit, 3)).toBe(true)
    // A search that accepts no limit is met whatever the seats
    expect(matchesWanted(seats(6), wanted(), 6)).toBe(true)
  })

  it("leaves out of its lobbies those that are set for more seats than it accepts", () => {
    const small = lobby("SMALLL", 1, { settings: { visibility: "public", seats: 3 } })
    const big = lobby("BIGGER", 2, { settings: { visibility: "public", seats: 5 } })
    expect(rankLobbies([small, big], choice({ maxOf: () => 5, wanted: () => ({ ...USUAL_WANTED, maxSeats: 3 }) })).map((one) => one.code)).toEqual(["SMALLL"])
    expect(rankLobbies([small, big], choice({ maxOf: () => 5 })).map((one) => one.code)).toEqual(["BIGGER", "SMALLL"])
  })

  it("does not look at an option that is not one of the game's expansions, and a search that wants none is met by a table with none on", () => {
    expect(matchesWanted(table({ diplomats: true, hint: false, fiveDifferent: true }), wanted())).toBe(true)
    expect(matchesWanted(table({ hint: true }), USUAL_WANTED)).toBe(true)
    expect(matchesWanted(table(undefined), USUAL_WANTED)).toBe(true)
  })

  it("leaves a lobby out of the search that is not played the way it wants, and puts the ones that are in their order", () => {
    const wants = wanted({ pace: "slow", expansions: ["queens"] })
    const slowQueens = lobby("SLOWQU", 1, { settings: { visibility: "public", seats: 4, pace: "slow" }, options: { queens: true } })
    const slowPlain = lobby("SLOWPL", 3, { settings: { visibility: "public", seats: 4, pace: "slow" }, options: {} })
    const usualQueens = lobby("USUQUE", 3, { options: { queens: true } })
    const another = lobby("SLOWQ2", 2, { settings: { visibility: "public", seats: 4, pace: "slow" }, options: { queens: true } })
    expect(rankLobbies([slowQueens, slowPlain, usualQueens, another], choice({ wanted: () => wants })).map((one) => one.code)).toEqual(["SLOWQ2", "SLOWQU"])
  })

  it("asks it of each game by its own: a lobby of another game is judged by that game's wishes", () => {
    const here = lobby("COURTI", 2, { options: { queens: true } })
    const there = lobby("FLIPPE", 2, { game: "flip-7", options: {} })
    const wantedOf = (queens: boolean) => (game: string): Wanted => (game === "courtisans" ? wanted({ expansions: queens ? ["queens"] : [] }) : USUAL_WANTED)
    expect(rankLobbies([here, there], choice({ wanted: wantedOf(true) })).map((one) => one.code)).toEqual(["COURTI", "FLIPPE"])
    expect(rankLobbies([here, there], choice({ wanted: wantedOf(false) })).map((one) => one.code)).toEqual(["FLIPPE"])
  })
})

const lobby = (code: string, seats: number, over: Partial<Lobby> & { settings?: TableSettings } = {}): Lobby => ({
  game: "courtisans",
  code,
  players: Array.from({ length: seats }, (_, index) => ({ id: `${code}-${index}` })),
  settings: { visibility: "public", pace: "normal", seats: 4 },
  createdAt: ago(10_000),
  ...over,
})

const choice = (over: Partial<Choice> = {}): Choice => ({
  mode: "normal",
  viewer: () => ({ tier: "Silver", language: "en" }),
  maxOf: () => 4,
  wanted: () => USUAL_WANTED,
  mine: new Set(),
  now: NOW,
  ...over,
})

describe("the lobbies seated people count", () => {
  it("do not count a seat that left", () => {
    expect(seated({ players: [{ id: "a" }, { id: "b", left: true }, { id: "c", left: false }] })).toBe(2)
  })

  it("have a key made of the game and the code", () => {
    expect(lobbyKey({ game: "courtisans", code: "ABC234" })).toBe("courtisans:ABC234")
  })
})

describe("rankLobbies", () => {
  it("puts the fullest lobby first, so that tables fill and begin", () => {
    const found = rankLobbies([lobby("AAAAAA", 1), lobby("BBBBBB", 3), lobby("CCCCCC", 2)], choice())
    expect(found.map((one) => one.code)).toEqual(["BBBBBB", "CCCCCC", "AAAAAA"])
  })

  it("puts the older of two lobbies as full first, and the code settles two opened at the same instant", () => {
    const found = rankLobbies([lobby("NEWEST", 2, { createdAt: ago(1_000) }), lobby("OLDEST", 2, { createdAt: ago(50_000) }), lobby("MIDDLE", 2, { createdAt: ago(20_000) })], choice())
    expect(found.map((one) => one.code)).toEqual(["OLDEST", "MIDDLE", "NEWEST"])
    const same = rankLobbies([lobby("BBBBBB", 1, { createdAt: ago(5_000) }), lobby("AAAAAA", 1, { createdAt: ago(5_000) })], choice())
    expect(same.map((one) => one.code)).toEqual(["AAAAAA", "BBBBBB"])
  })

  it("never mixes the modes: a normal search finds normal tables and a ranked one ranked tables", () => {
    const normal = lobby("NORMAL", 1)
    const ranked = lobby("RANKED", 1, { settings: { visibility: "public", pace: "normal", seats: 4, ranked: true, anchor: "Silver" } })
    expect(rankLobbies([normal, ranked], choice({ mode: "normal" })).map((one) => one.code)).toEqual(["NORMAL"])
    expect(rankLobbies([normal, ranked], choice({ mode: "ranked" })).map((one) => one.code)).toEqual(["RANKED"])
  })

  it("leaves out a table that is not played at the usual speed, and takes one that kept no speed", () => {
    const fast = lobby("FASTFA", 2, { settings: { visibility: "public", seats: 4, pace: "fast" } })
    const usual = lobby("USUALL", 1, { settings: { visibility: "public", seats: 4 } })
    expect(rankLobbies([fast, usual], choice()).map((one) => one.code)).toEqual(["USUALL"])
  })

  it("leaves out the lobbies where the visitor sits already", () => {
    const found = rankLobbies([lobby("MINEMI", 2), lobby("OTHERS", 1)], choice({ mine: new Set(["courtisans:MINEMI"]) }))
    expect(found.map((one) => one.code)).toEqual(["OTHERS"])
  })

  it("leaves out a full lobby, whatever the game takes, and counts the seats of a table that kept none as the game's most", () => {
    const full = lobby("FULLFU", 4)
    const smaller = lobby("SMALLS", 2, { settings: { visibility: "public", pace: "normal", seats: 2 } })
    const none = lobby("NOSEAT", 3, { settings: { visibility: "public" } })
    expect(rankLobbies([full, smaller, none], choice()).map((one) => one.code)).toEqual(["NOSEAT"])
    expect(rankLobbies([none], choice({ maxOf: () => 3 }))).toEqual([])
  })

  it("does not count a seat that left as taken", () => {
    const left = lobby("LEFTLE", 4, { players: [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d", left: true }] })
    expect(rankLobbies([left], choice())).toHaveLength(1)
  })

  it("leaves out a lobby whose rank or language the visitor does not meet", () => {
    const gold = lobby("GOLDGO", 2, { settings: { visibility: "public", seats: 4, minRank: "Gold" } })
    const french = lobby("FRENCH", 2, { settings: { visibility: "public", seats: 4, language: "fr" } })
    const open = lobby("OPENOP", 1)
    expect(rankLobbies([gold, french, open], choice()).map((one) => one.code)).toEqual(["OPENOP"])
    expect(rankLobbies([gold, french, open], choice({ viewer: () => ({ tier: "Platinum", language: "fr" }) })).map((one) => one.code)).toEqual(["FRENCH", "GOLDGO", "OPENOP"])
  })

  it("keeps a ranked search to the tables opened near its tier, and widens with the time they waited", () => {
    const gold = (code: string, waited: number) => lobby(code, 2, { settings: { visibility: "public", pace: "normal", seats: 4, ranked: true, anchor: "Gold" }, createdAt: ago(waited) })
    const silver = choice({ mode: "ranked", viewer: () => ({ tier: "Silver", language: "en" }) })
    const apprentice = choice({ mode: "ranked", viewer: () => ({ tier: "Apprentice", language: "en" }) })
    expect(rankLobbies([gold("FRESHF", 0)], silver)).toHaveLength(1)
    expect(rankLobbies([gold("FRESHF", 0)], apprentice)).toHaveLength(0)
    expect(rankLobbies([gold("WAITED", 2 * RANK_GAP_STEP_MS)], apprentice)).toHaveLength(1)
  })

  it("asks the criteria of each game of the lobbies it is given", () => {
    const other = lobby("OTHERG", 1, { game: "flip-7", settings: { visibility: "public", seats: 4, minRank: "Gold" } })
    const found = rankLobbies([lobby("COURTI", 1), other], choice({ viewer: (game) => ({ tier: game === "flip-7" ? "Platinum" : "Silver", language: "en" }) }))
    expect(found.map((one) => one.code)).toEqual(["COURTI", "OTHERG"])
  })

  it("does not change the list it is given", () => {
    const lobbies = [lobby("AAAAAA", 1), lobby("BBBBBB", 3)]
    rankLobbies(lobbies, choice())
    expect(lobbies.map((one) => one.code)).toEqual(["AAAAAA", "BBBBBB"])
  })
})

describe("isOlder", () => {
  it("is the one opened first, and the code settles the same instant", () => {
    expect(isOlder({ createdAt: ago(2_000), code: "ZZZZZZ" }, { createdAt: ago(1_000), code: "AAAAAA" })).toBe(true)
    expect(isOlder({ createdAt: ago(1_000), code: "AAAAAA" }, { createdAt: ago(2_000), code: "ZZZZZZ" })).toBe(false)
    expect(isOlder({ createdAt: ago(1_000), code: "AAAAAA" }, { createdAt: ago(1_000), code: "BBBBBB" })).toBe(true)
    expect(isOlder({ createdAt: ago(1_000), code: "AAAAAA" }, { createdAt: ago(1_000), code: "AAAAAA" })).toBe(false)
  })

  it("counts a table with no readable date as the oldest", () => {
    expect(isOlder({ createdAt: "", code: "AAAAAA" }, { createdAt: ago(1_000), code: "AAAAAA" })).toBe(true)
  })
})

describe("olderLobby", () => {
  const mine = { createdAt: ago(5_000), code: "MINEMI" }

  it("is the lobby a searcher who sits alone should move to: one that has somebody and was opened before theirs", () => {
    const candidates = [lobby("YOUNGE", 2, { createdAt: ago(1_000) }), lobby("ELDERS", 1, { createdAt: ago(9_000) })]
    expect(olderLobby(mine, candidates)?.code).toBe("ELDERS")
  })

  it("stays where it is when every other lobby is newer, so that two searchers who see each other's table agree on which one stays", () => {
    expect(olderLobby(mine, [lobby("YOUNGE", 2, { createdAt: ago(1_000) })])).toBeNull()
    expect(olderLobby({ createdAt: ago(9_000), code: "ELDERS" }, [lobby("MINEMI", 1, { createdAt: ago(5_000) })])).toBeNull()
  })

  it("does not move to an empty lobby", () => {
    expect(olderLobby(mine, [lobby("EMPTYE", 0, { createdAt: ago(9_000) })])).toBeNull()
  })

  it("is nothing when there is no other lobby", () => {
    expect(olderLobby(mine, [])).toBeNull()
  })
})

describe("settleOwn", () => {
  it("keeps the only lobby of the visitor and gives nothing up", () => {
    const only = lobby("ONLYYY", 1)
    expect(settleOwn([only])).toEqual({ stay: only, spares: [] })
  })

  it("keeps the older of two lobbies that two calls of the same moment opened and gives the other up, whichever order they come in", () => {
    const older = lobby("OLDERR", 1, { createdAt: ago(5_000) })
    const younger = lobby("YOUNGE", 1, { createdAt: ago(4_955) })
    expect(settleOwn([younger, older])).toEqual({ stay: older, spares: [younger] })
    expect(settleOwn([older, younger])).toEqual({ stay: older, spares: [younger] })
  })

  it("lets the code settle two lobbies opened at the same instant, so that both calls agree", () => {
    const a = lobby("AAAAAA", 1, { createdAt: ago(5_000) })
    const b = lobby("BBBBBB", 1, { createdAt: ago(5_000) })
    expect(settleOwn([b, a]).stay).toBe(a)
    expect(settleOwn([a, b]).stay).toBe(a)
  })

  it("keeps the fullest lobby whatever its age, and never gives up one where somebody sits with the visitor", () => {
    const alone = lobby("OLDERR", 1, { createdAt: ago(9_000) })
    const company = lobby("FULLER", 2, { createdAt: ago(1_000) })
    expect(settleOwn([alone, company])).toEqual({ stay: company, spares: [alone] })
    const both = settleOwn([lobby("BOTH_A", 2, { createdAt: ago(9_000) }), lobby("BOTH_B", 3, { createdAt: ago(1_000) })])
    expect(both.stay?.code).toBe("BOTH_B")
    expect(both.spares).toEqual([])
  })

  it("is nothing when the visitor sits at none", () => {
    expect(settleOwn([])).toEqual({ stay: null, spares: [] })
  })
})
