import { beforeEach, describe, expect, it, vi } from "vitest"
import { gameToOffer, type OpenGame, putOff, readOpenAnswer, RESUME_LATER_MS } from "./open-games"
import { resumeState } from "./pause"

const NOW = Date.parse("2026-12-27T20:00:00.000Z")
const open = (code: string, partial: Partial<OpenGame> = {}): OpenGame => ({ game: "skyjo", code, status: "paused", ranked: false, players: [{ nickname: "Ann", avatarUrl: null, present: false }], at: "2026-12-27T10:00:00.000Z", here: true, ...partial })
const back = [{ nickname: "Ann", avatarUrl: null, present: true }]

beforeEach(() => {
  const kept = new Map<string, string>()
  vi.stubGlobal("window", { localStorage: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) } })
})

describe("the game a player is told of when they come back", () => {
  it("is the first that this browser can go on with", () => {
    expect(gameToOffer([open("AAAA", { here: false }), open("BBBB"), open("CCCC")], NOW)?.code).toBe("BBBB")
    expect(gameToOffer([], NOW)).toBeNull()
  })

  it("is not one that was put off, for twelve hours, and the next one is told instead", () => {
    putOff(open("AAAA"), NOW)
    expect(gameToOffer([open("AAAA")], NOW + 1000)).toBeNull()
    expect(gameToOffer([open("AAAA"), open("BBBB")], NOW + 1000)?.code).toBe("BBBB")
    expect(gameToOffer([open("AAAA")], NOW + RESUME_LATER_MS)?.code).toBe("AAAA")
  })

  it("is told again when somebody comes back to its table, once", () => {
    putOff(open("AAAA"), NOW)
    const waited = open("AAAA", { players: back })
    expect(gameToOffer([waited], NOW + 1000)?.code).toBe("AAAA")
    putOff(waited, NOW + 2000)
    expect(gameToOffer([waited], NOW + 3000)).toBeNull()
  })
})

describe("the open games of an answer", () => {
  it("keeps the ones that have an address, and reads none in anything else", () => {
    expect(readOpenAnswer([open("AAAA"), { ...open("BBBB"), game: "../x" }, null, { game: "skyjo" }])).toEqual([open("AAAA")])
    expect(readOpenAnswer(undefined)).toEqual([])
  })
})

describe("whether a paused game can go on", () => {
  it("asks for both players of a game of two, and for more than half of a larger table", () => {
    expect([resumeState(1, 1), resumeState(2, 1), resumeState(2, 2)]).toEqual(["all", "waiting", "all"])
    expect([resumeState(3, 2), resumeState(4, 2), resumeState(4, 3), resumeState(3, 0)]).toEqual(["most", "waiting", "most", "waiting"])
  })
})
