import { describe, expect, it } from "vitest"
import { recentPlayers, trendScores } from "./trends"

const now = new Date("2026-12-27T12:00:00Z")
const ago = (days: number) => new Date(now.getTime() - days * 24 * 3600_000).toISOString()

describe("trendScores", () => {
  it("adds up the players of each game", () => {
    expect(trendScores([{ game: "trio", finishedAt: ago(0), players: 4 }, { game: "trio", finishedAt: ago(0), players: 3 }, { game: "odin", finishedAt: ago(0), players: 2 }], now)).toEqual({ trio: 7, odin: 2 })
  })

  it("halves a game every week", () => {
    expect(trendScores([{ game: "trio", finishedAt: ago(7), players: 4 }, { game: "odin", finishedAt: ago(14), players: 4 }], now)).toEqual({ trio: 2, odin: 1 })
  })

  it("leaves out what is older than a month, and a date that does not read", () => {
    expect(trendScores([{ game: "trio", finishedAt: ago(31), players: 4 }, { game: "odin", finishedAt: "?", players: 4 }], now)).toEqual({})
  })
})

describe("recentPlayers", () => {
  it("counts each person once a game, a member by their account and a guest by their nickname", () => {
    const seats = [{ userId: "a", name: "Ana" }, { userId: null, name: "Bob" }, { userId: null, name: null }]
    expect(
      recentPlayers(
        [
          { game: "trio", finishedAt: ago(1), seats },
          { game: "trio", finishedAt: ago(2), seats: [{ userId: "a", name: "Ana 2" }, { userId: null, name: " bob " }, { userId: "c", name: "Cy" }] },
          { game: "odin", finishedAt: ago(3), seats: [{ userId: "a", name: "Ana" }] },
        ],
        now,
      ),
    ).toEqual({ trio: 3, odin: 1 })
  })

  it("leaves out what is older than a month, and a date that does not read", () => {
    const seats = [{ userId: "a", name: "Ana" }]
    expect(recentPlayers([{ game: "trio", finishedAt: ago(31), seats }, { game: "odin", finishedAt: "?", seats }], now)).toEqual({})
  })
})
