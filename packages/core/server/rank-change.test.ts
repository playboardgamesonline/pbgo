import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({ from: vi.fn() }))

vi.mock("server-only", () => ({}))
vi.mock("./supabase", () => ({ supabaseAdmin: () => ({ from: mocks.from }) }))

import { rankOfPoints } from "../lib/ladder"
import { NO_RANK_CHANGE } from "../lib/rank-change"
import { readGameSeconds, readRankChange } from "./rank-change"

const USER = "0b9f6a52-8c0e-4d6e-9d53-4a1d2f6a7c11"
const TABLE = { game: "testgame", userId: USER, tableCreatedAt: "2026-11-08T10:00:00.000Z", startedAt: null }

beforeEach(() => {
  mocks.from.mockReset()
})

type Answer = { data: unknown; error: unknown }

/** The tables answer in turn: each `from(table)` takes the next answer queued for that table, and what is chained on it is recorded, so that a test can say what was asked. */
function tables(answers: Record<string, Answer[]>) {
  const log: { table: string; calls: [string, unknown[]][] }[] = []
  mocks.from.mockImplementation((table: string) => {
    const entry = { table, calls: [] as [string, unknown[]][] }
    log.push(entry)
    const answer = answers[table]?.shift() ?? { data: null, error: { message: `no answer left for ${table}` } }
    const chain: object = new Proxy(
      {},
      {
        get: (_target, name) =>
          name === "then"
            ? (resolve: (value: Answer) => unknown) => resolve(answer)
            : (...args: unknown[]) => {
                entry.calls.push([String(name), args])
                return chain
              },
      },
    )
    return chain
  })
  return log
}

/** The seat the member held in the latest game of the table, as the database answers it with the game it is joined to. */
const seat = (ranked: boolean) => ({ data: [{ game_result_id: "r1", finished_at: "2026-11-08T10:20:00.000Z", game_results: { game: "testgame", table_created_at: TABLE.tableCreatedAt, ranked } }], error: null })

describe("the experience of a game that was written down", () => {
  it("is what the member's seat holds, for a game that did not count for the rank", async () => {
    const log = tables({ game_participants: [seat(false), { data: [{ actions: 12 }], error: null }] })
    expect(await readRankChange(TABLE)).toEqual({ recorded: true, ranked: false, points: null, xp: 12 })
    // The second question is about the seat of the game and of the member
    const actionsQuery = log.filter((query) => query.table === "game_participants")[1]!
    expect(actionsQuery.calls).toContainEqual(["select", ["actions"]])
    expect(actionsQuery.calls).toContainEqual(["eq", ["game_result_id", "r1"]])
    expect(actionsQuery.calls).toContainEqual(["eq", ["user_id", USER]])
  })

  it("comes with the rank points of a game that counted for the rank", async () => {
    tables({ game_participants: [seat(true), { data: [{ actions: 31 }], error: null }], rating_changes: [{ data: { points_before: 100, points_after: 118 }, error: null }] })
    expect(await readRankChange(TABLE)).toEqual({ recorded: true, ranked: true, points: 18, rank: rankOfPoints(118), xp: 31, seats: [] })
  })

  it("comes with the rank points of every seat whose game counted, by its place at the table", async () => {
    tables({
      game_participants: [seat(true), { data: [{ actions: 31 }], error: null }, { data: [{ seat: 0, user_id: USER }, { seat: 1, user_id: "other" }, { seat: 2, user_id: null }], error: null }],
      rating_changes: [{ data: { points_before: 100, points_after: 118 }, error: null }, { data: [{ user_id: USER, points_before: 100, points_after: 118 }, { user_id: "other", points_before: 90, points_after: 79 }], error: null }],
    })
    expect((await readRankChange(TABLE)).seats).toEqual([
      { seat: 0, points: 18 },
      { seat: 1, points: -11 },
    ])
  })

  it("adds the actions of every seat the account held, and reads a figure the database sends as text", async () => {
    tables({ game_participants: [seat(false), { data: [{ actions: 5 }, { actions: "7" }], error: null }] })
    expect((await readRankChange(TABLE)).xp).toBe(12)
  })

  it("is 0 for a game where the member played no action", async () => {
    tables({ game_participants: [seat(false), { data: [{ actions: 0 }], error: null }] })
    expect((await readRankChange(TABLE)).xp).toBe(0)
  })

  it("is not known where the actions cannot be read (the migration is not applied yet), and the rank points are not lost for that", async () => {
    tables({
      game_participants: [seat(true), { data: null, error: { code: "42703", message: "column game_participants.actions does not exist" } }],
      rating_changes: [{ data: { points_before: 100, points_after: 89 }, error: null }],
    })
    expect(await readRankChange(TABLE)).toEqual({ recorded: true, ranked: true, points: -11, rank: rankOfPoints(89), xp: null, seats: [] })
  })

  it("is not known while the game is not written down, and without asking for the actions of an account that is no user of the database", async () => {
    tables({ game_participants: [{ data: [], error: null }] })
    expect(await readRankChange(TABLE)).toEqual(NO_RANK_CHANGE)
    mocks.from.mockClear()
    expect(await readRankChange({ ...TABLE, userId: "demo" })).toEqual(NO_RANK_CHANGE)
    expect(mocks.from).not.toHaveBeenCalled()
  })
})

describe("the length of a game that was written down", () => {
  const { game, tableCreatedAt } = TABLE

  it("is that of the latest game of the table since play began", async () => {
    const log = tables({ game_results: [{ data: [{ duration_s: 1440 }], error: null }] })
    expect(await readGameSeconds({ game, tableCreatedAt, startedAt: "2026-11-08T10:05:00.000Z" })).toBe(1440)
    expect(log[0]!.calls).toContainEqual(["gt", ["finished_at", "2026-11-08T10:05:00.000Z"]])
  })

  it("tells a game that is not written down from one whose length is not known", async () => {
    tables({ game_results: [{ data: [], error: null }, { data: [{ duration_s: null }], error: null }, { data: null, error: { message: "down" } }] })
    expect(await readGameSeconds({ game, tableCreatedAt, startedAt: null })).toBeUndefined()
    expect(await readGameSeconds({ game, tableCreatedAt, startedAt: null })).toBeNull()
    expect(await readGameSeconds({ game, tableCreatedAt, startedAt: null })).toBeNull()
  })
})
