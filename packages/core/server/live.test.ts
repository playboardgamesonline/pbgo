import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("./supabase", () => ({ supabaseAdmin: () => ({}) }))

import { liveTableOf, parisMidnight, sortLiveTables } from "./live"

const NOW = Date.parse("2026-12-09T22:00:00Z")
const ago = (ms: number) => new Date(NOW - ms).toISOString()

const row = (over: Record<string, unknown> = {}) => ({
  game: "skyjo",
  code: "ABCD",
  status: "playing" as const,
  host_id: "a",
  players: [
    { id: "a", nickname: "Alex", tag: 42 },
    { id: "b", nickname: "Guest" },
    { id: "c", nickname: "Gone", tag: 7, left: true },
  ],
  seen: { a: ago(30_000), b: ago(5 * 60_000), c: ago(10_000) },
  member_ids: { a: "u1", c: "u2" },
  ranked: false,
  settings: { visibility: "public", pace: "fast", ranked: true },
  created_at: ago(3_600_000),
  started_at: ago(1_800_000),
  updated_at: ago(60_000),
  ...over,
})

describe("liveTableOf", () => {
  it("tells who is here, who is a member and who left", () => {
    const t = liveTableOf(row(), NOW)
    expect(t.players.map((p) => [p.nickname, p.present, p.member, p.left, p.host])).toEqual([
      ["Alex", true, true, false, true],
      ["Guest", false, false, false, false],
      ["Gone", false, true, true, false],
    ])
    expect(t.active).toBe(true)
    expect(t.ranked).toBe(true)
    expect(t.visibility).toBe("public")
    expect(t.pace).toBe("fast")
    expect(t.lastSeenAt).toBe(ago(10_000))
  })

  it("is idle when no seat was seen in the last two minutes", () => {
    const t = liveTableOf(row({ seen: { a: ago(3 * 60_000) } }), NOW)
    expect(t.active).toBe(false)
  })

  it("reads a table with no settings and no presence", () => {
    const t = liveTableOf(row({ seen: null, member_ids: null, settings: null, players: null }), NOW)
    expect(t).toMatchObject({ players: [], active: false, visibility: "private", ranked: false, lastSeenAt: null })
  })
})

describe("sortLiveTables", () => {
  it("lists the tables someone is at first, then playing, starting and lobbies, then the newest", () => {
    const idle = liveTableOf(row({ code: "IDLE", seen: {} }), NOW)
    const lobby = liveTableOf(row({ code: "LOBY", status: "lobby" }), NOW)
    const old = liveTableOf(row({ code: "OLD1", created_at: ago(7_200_000) }), NOW)
    const fresh = liveTableOf(row({ code: "NEW1" }), NOW)
    expect(sortLiveTables([idle, lobby, old, fresh]).map((t) => t.code)).toEqual(["NEW1", "OLD1", "LOBY", "IDLE"])
  })
})

describe("parisMidnight", () => {
  it("is the start of the day in Paris, winter and summer", () => {
    expect(parisMidnight(new Date("2026-12-09T23:30:00Z"))).toBe("2026-12-09T23:00:00.000Z")
    expect(parisMidnight(new Date("2026-12-09T12:00:00Z"))).toBe("2026-12-08T23:00:00.000Z")
    expect(parisMidnight(new Date("2026-07-01T12:00:00Z"))).toBe("2026-06-30T22:00:00.000Z")
  })
})
