import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  after: vi.fn<(callback: () => unknown) => void>(),
  track: vi.fn<(event: string, distinctId: string, properties: object, sessionId?: string | null) => Promise<void>>(async () => {}),
  headers: vi.fn<() => Promise<Headers>>(async () => new Headers()),
}))
vi.mock("server-only", () => ({}))
vi.mock("next/server", () => ({ after: mocks.after }))
vi.mock("next/headers", () => ({ headers: mocks.headers }))
vi.mock("@pbgo/analytics/server", () => ({ track: mocks.track, identifyPerson: vi.fn(async () => {}) }))

import { gameFinishedProperties, groupOf, personOf, trackAfter, trackAnonymously, trackGameFinished } from "./analytics"

/** `after` of a request: the callbacks wait for the response, here for the test to run them */
const scheduled: Array<() => unknown> = []
const runScheduled = async () => {
  await Promise.all(scheduled.splice(0).map((callback) => callback()))
}

const SESSION = "019a2b3c-4d5e-7f60-8a9b-0c1d2e3f4a5b"

beforeEach(() => {
  scheduled.length = 0
  mocks.after.mockReset()
  mocks.after.mockImplementation((callback) => void scheduled.push(callback))
  mocks.track.mockReset()
  mocks.headers.mockReset()
  mocks.headers.mockImplementation(async () => new Headers())
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("trackAfter", () => {
  it("sends the event once the response has left, not while the request is served", async () => {
    trackAfter("player_joined", "player-1", { game: "courtisans", seat: 1, players: 2, visibility: "private" })
    expect(mocks.track).not.toHaveBeenCalled()
    await runScheduled()
    expect(mocks.track).toHaveBeenCalledTimes(1)
    expect(mocks.track).toHaveBeenCalledWith("player_joined", "player-1", { game: "courtisans", seat: 1, players: 2, visibility: "private" }, null)
  })

  it("carries the PostHog session that the browser of the request sent", async () => {
    mocks.headers.mockImplementation(async () => new Headers({ "x-posthog-session-id": SESSION }))
    trackAfter("game_created", "player-1", { game: "courtisans", options: {}, max_players: 4, locale: "en", visibility: "public" })
    await runScheduled()
    expect(mocks.track.mock.calls[0]?.[3]).toBe(SESSION)
  })

  it("drops a session header that is not a session id", async () => {
    mocks.headers.mockImplementation(async () => new Headers({ "x-posthog-session-id": "<script>" }))
    trackAfter("quick_play_started", "player-1", { mode: "normal", games: ["courtisans"] })
    await runScheduled()
    expect(mocks.track.mock.calls[0]?.[3]).toBeNull()
  })

  it("leaves the session out when asked to, without reading the request", async () => {
    mocks.headers.mockImplementation(async () => new Headers({ "x-posthog-session-id": SESSION }))
    trackAfter("game_started", "host", { game: "courtisans", players: 2, options: {}, visibility: "private" }, { session: "none" })
    await runScheduled()
    expect(mocks.headers).not.toHaveBeenCalled()
    expect(mocks.track.mock.calls[0]?.[3]).toBeNull()
  })

  it("sends the event without a session when there is no request to read", async () => {
    mocks.headers.mockImplementation(() => {
      throw new Error("`headers` was called outside a request scope")
    })
    trackAfter("rematch_started", "player-1", { game: "courtisans" })
    await runScheduled()
    expect(mocks.track).toHaveBeenCalledWith("rematch_started", "player-1", { game: "courtisans" }, null)
  })
})

describe("trackAnonymously", () => {
  it("never carries the session of the request", async () => {
    mocks.headers.mockImplementation(async () => new Headers({ "x-posthog-session-id": SESSION }))
    trackAnonymously("signed_out", {})
    await runScheduled()
    expect(mocks.headers).not.toHaveBeenCalled()
    expect(mocks.track.mock.calls[0]?.[3]).toBeNull()
  })

  it("sends nothing for a request without a player", async () => {
    trackAfter("chat_message_sent", null, { game: "courtisans", kind: "text" })
    expect(mocks.after).not.toHaveBeenCalled()
    await runScheduled()
    expect(mocks.track).not.toHaveBeenCalled()
  })

  it("never breaks the request when the callback cannot be scheduled", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    mocks.after.mockImplementation(() => {
      throw new Error("`after` was called outside a request scope")
    })
    expect(() => trackAfter("rematch_started", "player-1", { game: "courtisans" })).not.toThrow()
    expect(error).toHaveBeenCalledTimes(1)
    expect(String(error.mock.calls[0]?.[0])).toContain("rematch_started")
  })
})

describe("gameFinishedProperties", () => {
  const row = { players: [{ id: "a" }, { id: "b" }, { id: "c" }], version: 42, created_at: "2026-01-01T10:00:00.000Z", updated_at: "2026-01-01T10:25:30.400Z" }

  it("describes the table that has just ended, as an approximation it says so", () => {
    expect(gameFinishedProperties("courtisans", row as never)).toEqual({
      game: "courtisans",
      group: groupOf("courtisans", row.players),
      duration_s: 1530,
      players: 3,
      moves_count: 42,
      ended_by: "natural",
      approximate: true,
    })
  })

  it("rounds the duration to the second", () => {
    expect(gameFinishedProperties("courtisans", { ...row, updated_at: "2026-01-01T10:00:00.499Z" } as never).duration_s).toBe(0)
    expect(gameFinishedProperties("courtisans", { ...row, updated_at: "2026-01-01T10:00:00.500Z" } as never).duration_s).toBe(1)
  })

  it("leaves the duration out when the row has no usable dates", () => {
    for (const dates of [
      { created_at: undefined },
      { updated_at: undefined },
      { created_at: "not a date" },
      { updated_at: "2026-01-01T09:59:59.000Z" }, // before the creation: a clock that went back, not a negative game
    ]) {
      const properties = gameFinishedProperties("courtisans", { ...row, ...dates } as never)
      expect(properties).not.toHaveProperty("duration_s")
      expect(properties).toMatchObject({ players: 3, moves_count: 42, approximate: true })
    }
  })

  it("carries nothing a player typed: no name, no table code, no id", () => {
    const keys = Object.keys(gameFinishedProperties("courtisans", { ...row, code: "ABC123", host_id: "a" } as never)).sort()
    expect(keys).toEqual(["approximate", "duration_s", "ended_by", "game", "group", "moves_count", "players"])
  })
})

describe("groupOf", () => {
  it("is the same for the same players, whatever their seats", () => {
    expect(groupOf("courtisans", [{ id: "a" }, { id: "b" }])).toBe(groupOf("courtisans", [{ id: "b" }, { id: "a" }]))
    expect(groupOf("courtisans", [{ id: "a" }, { id: "b" }])).toMatch(/^[0-9a-f]{16}$/)
  })

  it("changes with a player or with the game", () => {
    const group = groupOf("courtisans", [{ id: "a" }, { id: "b" }])
    expect(groupOf("courtisans", [{ id: "a" }, { id: "c" }])).not.toBe(group)
    expect(groupOf("skyjo", [{ id: "a" }, { id: "b" }])).not.toBe(group)
  })

  it("names no group for a table of one", () => {
    expect(groupOf("courtisans", [{ id: "a" }])).toBeUndefined()
  })
})

describe("trackGameFinished", () => {
  const row = { players: [{ id: "a" }, { id: "b" }], version: 7, created_at: "2026-01-01T10:00:00.000Z", updated_at: "2026-01-01T10:10:00.000Z" }

  it("sends game_finished for the player whose request ended the game", async () => {
    trackGameFinished("courtisans", row as never, "a")
    await runScheduled()
    expect(mocks.track).toHaveBeenCalledWith("game_finished", "a", {
      game: "courtisans",
      group: groupOf("courtisans", row.players),
      duration_s: 600,
      players: 2,
      moves_count: 7,
      ended_by: "natural",
      approximate: true,
    }, null)
  })

  it("sends nothing without a player", async () => {
    trackGameFinished("courtisans", row as never, null)
    await runScheduled()
    expect(mocks.track).not.toHaveBeenCalled()
  })
})

describe("personOf", () => {
  it("names a member by their handle, with their account and the address of their profile", () => {
    expect(personOf({ profile: { nickname: "Alex", tag: 42 }, memberId: "member-1" })).toEqual({
      player_type: "member",
      username: "Alex#0042",
      nickname: "Alex",
      tag: 42,
      member_id: "member-1",
      profile_url: "https://playboardgamesonline.app/player/Alex-0042",
    })
  })

  it("names a guest by the nickname they typed, and a tag sent by a guest makes no member", () => {
    expect(personOf({ profile: { nickname: "Marly" }, memberId: null })).toEqual({ player_type: "guest", username: "Marly", nickname: "Marly" })
    expect(personOf({ profile: { nickname: "Marly", tag: 7 }, memberId: null }).player_type).toBe("guest")
  })
})
