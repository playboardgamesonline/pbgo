import { describe, expect, it } from "vitest"
import { playOn } from "@pbgo/engine-kit"
import { yams } from "./game"
import { scoreOf, totalsOf } from "./scoring"
import { CATEGORIES, type State } from "./types"

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
const roll = (s: State, playerId: string, keep?: number[]) => yams.apply(s, { type: "roll", playerId, ...(keep ? { keep } : {}) })
const score = (s: State, playerId: string, category: string) => yams.apply(s, { type: "score", playerId, category })

describe("Yam's", () => {
  it("scores every box of the sheet", () => {
    expect(scoreOf("fives", [5, 5, 2, 5, 1])).toBe(15)
    expect(scoreOf("threeKind", [4, 4, 4, 2, 1])).toBe(15)
    expect(scoreOf("threeKind", [4, 4, 3, 2, 1])).toBe(0)
    expect(scoreOf("fourKind", [6, 6, 6, 6, 1])).toBe(25)
    expect(scoreOf("fullHouse", [3, 3, 2, 2, 2])).toBe(25)
    expect(scoreOf("fullHouse", [3, 3, 3, 3, 3])).toBe(0)
    expect(scoreOf("smallStraight", [1, 2, 3, 4, 6])).toBe(30)
    expect(scoreOf("smallStraight", [3, 4, 5, 6, 6])).toBe(30)
    expect(scoreOf("largeStraight", [2, 3, 4, 5, 6])).toBe(40)
    expect(scoreOf("largeStraight", [1, 2, 3, 4, 6])).toBe(0)
    expect(scoreOf("yams", [2, 2, 2, 2, 2])).toBe(50)
    expect(scoreOf("chance", [1, 2, 3, 4, 6])).toBe(16)
    expect(totalsOf([3, 6, 9, 12, 15, 18, null, null, null, null, null, null, null], 0)).toEqual({ upper: 63, bonus: 35, total: 98 })
  })

  it("rolls the five dice, then those not kept, three times at the most", () => {
    let s = yams.setup({ players: players(2), options: {}, seed: 3 })
    expect(() => score(s, "p0", "chance")).toThrow(expect.objectContaining({ code: "ROLL_FIRST" }))
    expect(() => roll(s, "p1")).toThrow(expect.objectContaining({ code: "NOT_YOUR_TURN" }))
    s = roll(s, "p0")
    expect(s.dice).toHaveLength(5)
    const kept = s.dice.slice(0, 2)
    s = roll(s, "p0", [0, 1])
    expect(s.dice.slice(0, 2)).toEqual(kept)
    expect(() => roll(s, "p0", [0, 0])).toThrow(expect.objectContaining({ code: "INVALID_KEEP" }))
    expect(() => roll(s, "p0", [0, 1, 2, 3, 4])).toThrow(expect.objectContaining({ code: "INVALID_KEEP" }))
    s = roll(s, "p0", [])
    expect(() => roll(s, "p0")).toThrow(expect.objectContaining({ code: "NO_ROLL_LEFT" }))
    s = score(s, "p0", "chance")
    expect(s.players[0]!.scores[CATEGORIES.indexOf("chance")]).toBeGreaterThan(0)
    expect(s.activePlayer).toBe(1)
    expect(s.dice).toEqual([])
  })

  it("never writes twice in a box, nor in a box that does not exist", () => {
    let s = roll(yams.setup({ players: players(1), options: {}, seed: 4 }), "p0")
    expect(() => score(s, "p0", "nothing")).toThrow(expect.objectContaining({ code: "INVALID_CATEGORY" }))
    s = roll(score(s, "p0", "ones"), "p0")
    expect(s.round).toBe(2)
    expect(() => score(s, "p0", "ones")).toThrow(expect.objectContaining({ code: "CATEGORY_TAKEN" }))
  })

  it("adds 100 for a Yam's rolled once the Yam's box holds 50, when the option is on", () => {
    const base = roll(yams.setup({ players: players(1), options: {}, seed: 5 }), "p0")
    const ready: State = { ...base, dice: [4, 4, 4, 4, 4], players: [{ ...base.players[0]!, scores: CATEGORIES.map((c) => (c === "yams" ? 50 : null)) }] }
    expect(score(ready, "p0", "fours").players[0]!.extra).toBe(100)
    expect(score({ ...ready, options: { ...ready.options, extraYams: false } }, "p0", "fours").players[0]!.extra).toBe(0)
    const zero: State = { ...ready, players: [{ ...ready.players[0]!, scores: CATEGORIES.map((c) => (c === "yams" ? 0 : null)) }] }
    expect(score(zero, "p0", "fours").players[0]!.extra).toBe(0)
  })

  it("plays whole games of 13 rounds alone and at 8, every box filled, the highest total winning", () => {
    for (const [seed, n] of [[1, 1], [2, 2], [3, 5], [4, 8]] as const) {
      const ended = playOn(yams, yams.setup({ players: players(n), options: {}, seed }), 20000)
      expect(ended.phase).toBe("over")
      for (const player of ended.players) expect(player.scores.every((value) => value !== null)).toBe(true)
      const view = yams.view(ended, "p0")
      const best = Math.max(...view.players.map((p) => p.total))
      expect(view.results!.winners.sort()).toEqual(view.players.filter((p) => p.total === best).map((p) => p.id).sort())
      expect(ended.thrown).toBe(n * 13)
    }
  })

  it("shows what each free box would score for the dice on the table", () => {
    const s = roll(yams.setup({ players: players(2), options: {}, seed: 6 }), "p0")
    const view = yams.view(s, "p1")
    expect(view.potential).toEqual(CATEGORIES.map((c) => scoreOf(c, s.dice)))
    expect(yams.view(yams.setup({ players: players(2), options: {}, seed: 6 }), "p1").potential.every((p) => p === null)).toBe(true)
  })

  it("carries no text in its options or score lines", () => {
    for (const [key, def] of Object.entries(yams.options)) {
      expect(def, key).not.toHaveProperty("label")
      expect(def, key).not.toHaveProperty("help")
    }
    const ended = playOn(yams, yams.setup({ players: players(3), options: {}, seed: 3 }), 20000)
    for (const line of yams.view(ended, "p0").results!.players.flatMap((p) => p.detail)) expect(yams.scoreLines).toContain(line.key)
  })

  it("debug commands", () => {
    const s = yams.setup({ players: players(3), options: {}, seed: 5 })
    expect(yams.debug!.rolled!(s).rolls).toBe(1)
    expect(yams.debug!.turn!(s).activePlayer).toBe(1)
    expect(yams.debug!.round!(s).round).toBe(2)
    expect(yams.debug!.over!(s).phase).toBe("over")
  })
})
