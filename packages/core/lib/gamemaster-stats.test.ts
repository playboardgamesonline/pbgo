import { describe, expect, it } from "vitest"
import { duration, gameOfPath, isTestTable, lastDays, parseHiddenMembers, parisDay, percent, perDay, periodOf, hasBefore, FIRST_DAY } from "./gamemaster-stats"

const SLUGS = ["skyjo", "flip-7", "flip-7-vengeance"]

describe("periodOf", () => {
  it("reads the periods of ?period=, 24 h for anything else", () => {
    expect(periodOf("7d").hours).toBe(168)
    expect(periodOf("30d").hours).toBe(720)
    for (const v of [undefined, "", "1y", ["7d"], 7]) expect(periodOf(v).key).toBe("24h")
  })

  it("goes back to the first day for all time, which has no period before it", () => {
    const now = new Date("2027-01-01T12:30:00+01:00")
    const all = periodOf("all", "24h", now)
    expect(now.getTime() - all.hours * 3600_000).toBeLessThanOrEqual(Date.parse(FIRST_DAY))
    expect(now.getTime() - (all.hours - 1) * 3600_000).toBeGreaterThan(Date.parse(FIRST_DAY))
    expect(hasBefore(all)).toBe(false)
    expect(hasBefore(periodOf("30d"))).toBe(true)
  })
})

describe("days in Paris", () => {
  it("takes the day of Paris, not of UTC", () => {
    expect(parisDay("2026-12-12T23:30:00Z")).toBe("2026-12-13")
    expect(parisDay("2026-07-12T22:30:00Z")).toBe("2026-07-13")
  })

  it("lists the last days, oldest first, each once across a change of the clocks", () => {
    expect(lastDays(3, new Date("2026-12-13T01:00:00Z"))).toEqual(["2026-12-11", "2026-12-12", "2026-12-13"])
    const march = lastDays(5, new Date("2026-03-31T10:00:00Z"))
    expect(new Set(march).size).toBe(march.length)
    expect(march.at(-1)).toBe("2026-03-31")
  })

  it("counts the items of each day and drops the others", () => {
    const days = ["2026-12-12", "2026-12-13"]
    expect(perDay(days, ["2026-12-12T10:00:00Z", "2026-12-12T23:30:00Z", "2026-12-12T12:00:00Z", "2026-11-01T00:00:00Z"])).toEqual([
      { date: "2026-12-12", value: 2 },
      { date: "2026-12-13", value: 1 },
    ])
  })
})

describe("gameOfPath", () => {
  it("finds the game of its pages and its boards", () => {
    expect(gameOfPath("/game/skyjo", SLUGS)).toBe("skyjo")
    expect(gameOfPath("/fr/game/flip-7", SLUGS)).toBe("flip-7")
    expect(gameOfPath("/skyjo", SLUGS)).toBe("skyjo")
    expect(gameOfPath("/flip-7-vengeance/game/:code", SLUGS)).toBe("flip-7-vengeance")
    expect(gameOfPath("/game/skyjo/:code?x=1", SLUGS)).toBe("skyjo")
  })

  it("gives no game to the platform's pages and to unknown slugs", () => {
    for (const path of [null, undefined, "", "/", "/games", "/me/profile", "/game/unknown", "/fr", "/player/Alex-0042"]) expect(gameOfPath(path, SLUGS)).toBeNull()
  })
})

describe("isTestTable", () => {
  const hidden = parseHiddenMembers(" A1, b2\nc3 ")

  it("reads the hidden members, any case and separator", () => {
    expect([...hidden]).toEqual(["a1", "b2", "c3"])
    expect(parseHiddenMembers(undefined).size).toBe(0)
  })

  it("is a table where only the owner's accounts sat, guests or not", () => {
    expect(isTestTable(["A1"], hidden)).toBe(true)
    expect(isTestTable(["a1", "b2", null, null], hidden)).toBe(true)
  })

  it("counts a table with a real member, or of guests alone, or when nobody is hidden", () => {
    expect(isTestTable(["a1", "zz"], hidden)).toBe(false)
    expect(isTestTable([null, null], hidden)).toBe(false)
    expect(isTestTable([], hidden)).toBe(false)
    expect(isTestTable(["a1"], new Set())).toBe(false)
  })
})

describe("figures", () => {
  it("rounds a percentage, none of nothing", () => {
    expect(percent(1, 3)).toBe(33)
    expect(percent(3, 0)).toBeNull()
  })

  it("writes a length of time", () => {
    expect(duration(null)).toBe("—")
    expect(duration(42)).toBe("42 s")
    expect(duration(12 * 60 + 10)).toBe("12 min")
    expect(duration(3900)).toBe("1 h 05")
  })
})
