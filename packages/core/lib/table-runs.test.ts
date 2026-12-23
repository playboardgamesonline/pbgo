import { describe, expect, it } from "vitest"
import { type BoardSession, finishRate, replayUrl, runsByGame, runsOf, runTotals } from "./table-runs"

const T = 1_800_000_000
const MIN = 60
const NOW = T + 24 * 3600

const session = (id: string, game: string, first: number, last: number, name: string | null, recordedFrom: number | null = null): BoardSession => ({ id, game, first, last, name, recordedFrom })

describe("runsOf", () => {
  it("finds the end of a game by its group, and leaves another group's end alone", () => {
    const runs = runsOf(
      [
        { at: T, game: "trio", group: "a", players: 3 },
        { at: T + MIN, game: "trio", group: "b", players: 3 },
      ],
      [{ at: T + 20 * MIN, game: "trio", group: "a" }],
      [],
      NOW,
    )
    expect(runs.map((r) => [r.at, r.state, r.lastedS])).toEqual([
      [T + MIN, "abandoned", null],
      [T, "finished", 20 * MIN],
    ])
  })

  it("does not take the end of the group's next game for this one", () => {
    const runs = runsOf(
      [
        { at: T, game: "skyjo", group: "a", players: 2 },
        { at: T + 30 * MIN, game: "skyjo", group: "a", players: 2 },
      ],
      [{ at: T + 50 * MIN, game: "skyjo", group: "a" }],
      [],
      NOW,
    )
    expect(runs.map((r) => r.state)).toEqual(["finished", "abandoned"])
  })

  it("a game past six hours with no end was left", () => {
    const [run] = runsOf([{ at: T, game: "hanabi", group: "a", players: 2 }], [{ at: T + 7 * 3600, game: "hanabi", group: "a" }], [], NOW)
    expect(run!.state).toBe("abandoned")
  })

  it("says how long a left game went on, from the last player seen on its board, and links each recording at its start", () => {
    const [run] = runsOf(
      [{ at: T, game: "courtisans", group: "a", players: 2 }],
      [],
      [
        session("s1", "courtisans", T - 2 * MIN, T + 4 * MIN, "Alex#0042", T - 5 * MIN),
        session("s2", "courtisans", T - MIN, T + 9 * MIN, "Sam"),
        session("s3", "trio", T, T + 30 * MIN, "Other"),
        session("s4", "courtisans", T + 40 * MIN, T + 50 * MIN, "Later"),
      ],
      NOW,
    )
    expect(run!.lastedS).toBe(9 * MIN)
    expect(run!.seen).toEqual([
      { session: "s1", name: "Alex#0042", replayAt: 5 * MIN },
      { session: "s2", name: "Sam", replayAt: null },
    ])
  })

  it("stops the time played at the next game begun on the same board", () => {
    const [, first] = runsOf(
      [
        { at: T, game: "trio", group: "a", players: 3 },
        { at: T + 8 * MIN, game: "trio", group: "b", players: 3 },
      ],
      [{ at: T + 30 * MIN, game: "trio", group: "b" }],
      [session("s1", "trio", T - MIN, T + 30 * MIN, "Honie")],
      NOW,
    )
    expect(first!.lastedS).toBe(8 * MIN)
  })

  it("a game seen on its board a few minutes ago is being played", () => {
    const [run] = runsOf([{ at: NOW - 40 * MIN, game: "dnup", group: "a", players: 2 }], [], [session("s1", "dnup", NOW - 41 * MIN, NOW - 2 * MIN, null)], NOW)
    expect(run!.state).toBe("playing")
  })
})

describe("totals", () => {
  const runs = runsOf(
    [
      { at: T, game: "trio", group: "a", players: 3 },
      { at: T + 3600, game: "trio", group: "b", players: 3 },
      { at: T + 7200, game: "flip-7", group: "c", players: 3 },
    ],
    [{ at: T + 600, game: "trio", group: "a" }],
    [],
    NOW,
  )

  it("counts the games of a window by how they ended, and the share played to the end", () => {
    const totals = runTotals(runs, T, T + 7200)
    expect(totals).toEqual({ started: 2, finished: 1, abandoned: 1, playing: 0 })
    expect(finishRate(totals)).toBe(50)
    expect(finishRate({ started: 0, finished: 0, abandoned: 0, playing: 0 })).toBeNull()
  })

  it("groups them by game, the most begun first", () => {
    expect(runsByGame(runs, T, NOW)).toEqual([
      { game: "trio", started: 2, finished: 1, abandoned: 1, rate: 50 },
      { game: "flip-7", started: 1, finished: 0, abandoned: 1, rate: 0 },
    ])
  })
})

describe("replayUrl", () => {
  it("opens the replay at the second the game began", () => {
    expect(replayUrl("https://eu.posthog.com/", "300442", "abc", 61.4)).toBe("https://eu.posthog.com/project/300442/replay/abc?t=61")
    expect(replayUrl("https://eu.posthog.com", "300442", "abc", 0)).toBe("https://eu.posthog.com/project/300442/replay/abc")
  })
})
