import { describe, expect, it } from "vitest"
import { compareGames, exploreOf, headlineOf, leftOf, newMembersOf, playerKey } from "./game-compare"
import type { ResultIn } from "./gamemaster-analytics"
import { gameOfPath } from "./gamemaster-stats"
import { FUNNELS, funnelQuery } from "./posthog-funnels"

const NOW = Date.parse("2026-12-29T12:00:00Z")
const H = 3600_000
const DAY = 24 * H
const FROM = NOW - 30 * DAY

const result = (msAgo: number, game: string, who: (string | null)[], endReason = "finished"): ResultIn => ({
  game,
  finishedAt: new Date(NOW - msAgo).toISOString(),
  durationS: 600,
  players: who.length,
  ranked: false,
  pace: null,
  endReason,
  seats: who.map((w) => (w?.startsWith("guest:") ? null : w)),
  who,
})

const results = [
  result(H, "trio", ["a", "guest:zoe"]),
  result(2 * H, "trio", ["a", "b"]),
  result(3 * DAY, "trio", ["a", "guest:zoe"]),
  result(H, "skyjo", ["b", null]),
  result(H, "skyjo", ["c"], "abandoned"),
  result(40 * DAY, "skyjo", ["a"]),
]

describe("the games side by side", () => {
  it("tells a member by their account and a guest by their nickname", () => {
    expect(playerKey("id", "Zoe")).toBe("id")
    expect(playerKey(null, " Zoe ")).toBe("guest:zoe")
    expect(playerKey(null, " ")).toBeNull()
  })

  it("counts the people, those who play again and those who come back another day", () => {
    const [trio, skyjo] = compareGames(results, null, null, FROM, NOW)
    expect(trio).toMatchObject({ game: "trio", games: 3, players: 3, replay: 67, comeBack: 67, left: null, found: null })
    expect(skyjo).toMatchObject({ game: "skyjo", games: 1, players: 1, replay: 0, comeBack: 0 })
  })

  it("does not take two games of one evening for a return", () => {
    const [g] = compareGames([result(H, "trio", ["a"]), result(2 * H, "trio", ["a"])], null, null, FROM, NOW)
    expect(g).toMatchObject({ replay: 100, comeBack: 0 })
  })

  it("lists a game that was only looked for, with the share that found a table", () => {
    const list = compareGames(results, null, new Map([["odin", { searches: 8, matched: 2 }]]), FROM, NOW)
    expect(list.at(-1)).toMatchObject({ game: "odin", games: 0, players: 0, replay: null, searches: 8, found: 25 })
  })

  it("follows each table to its end, a rematch or a table still being played left out", () => {
    const s = NOW / 1000
    const starts = [
      { at: s - 9000, game: "trio", group: "g", players: 2 },
      { at: s - 8000, game: "trio", group: "g", players: 2 },
      { at: s - 60, game: "trio", group: "h", players: 2 },
    ]
    // Two ends (a rematch) after the second start: the first table has none
    const finishes = [
      { at: s - 7500, game: "trio", group: "g" },
      { at: s - 7000, game: "trio", group: "g" },
    ]
    expect(leftOf(starts, finishes, FROM, NOW).get("trio")).toEqual({ began: 3, finished: 1, left: 1 })
    expect(compareGames([], { starts, finishes }, null, FROM, NOW)[0]).toMatchObject({ began: 3, left: 50 })
  })

  it("says who tries another game and who comes back", () => {
    expect(exploreOf(results, FROM, NOW)).toEqual({ players: 3, severalGames: 1, severalDays: 2 })
  })

  it("follows the accounts of the period", () => {
    const signups = [
      { userId: "a", createdAt: new Date(NOW - 5 * DAY).toISOString() },
      { userId: "b", createdAt: new Date(NOW - 5 * DAY).toISOString() },
      { userId: "z", createdAt: new Date(NOW - 5 * DAY).toISOString() },
      { userId: "c", createdAt: new Date(NOW - 50 * DAY).toISOString() },
    ]
    expect(newMembersOf({ results, signups }, NOW - 7 * DAY, NOW)).toEqual({ accounts: 3, played: 2, cameBack: 1 })
  })
})

describe("the sentence at the head", () => {
  const figure = (value: number, previous: number) => ({ value, previous, series: [] })
  it("names the figure that moved the most for its size", () => {
    expect(headlineOf({ newMembers: figure(3, 1), gamesFinished: figure(60, 30), players: figure(50, 45) }, { value: 200, previous: 190 }, "7 days")).toBe("Games played moved the most: 60, up 100% from 30 in the 7 days before.")
  })
  it("says nothing when nothing moved", () => {
    expect(headlineOf({ newMembers: figure(3, 1), gamesFinished: figure(12, 11), players: figure(20, 22) }, null, "24 h")).toBeNull()
  })
})

describe("the funnels", () => {
  it("are visits, with the project's filter of test accounts", () => {
    for (const f of FUNNELS) {
      const q = funnelQuery(f, "-7d")
      expect(q.filterTestAccounts).toBe(true)
      expect(q.funnelsFilter.funnelAggregateByHogQL).toBe("properties.$session_id")
      expect(q.series.map((s) => s.custom_name)).toEqual(f.steps.map((s) => s.label))
    }
  })
})

describe("the game of a page", () => {
  it("reads every language of the hub", () => {
    expect(gameOfPath("/ja/game/trio", ["trio"])).toBe("trio")
    expect(gameOfPath("/trio/game/:code", ["trio"])).toBe("trio")
  })
})
