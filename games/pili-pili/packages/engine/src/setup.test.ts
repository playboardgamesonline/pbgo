import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { MISSIONS, MISSION_KEYS } from "./missions"
import { act, layout, names, newState, players, problems, refusal, seedOf, viewOf } from "./test-utils"
import { setupStep } from "./setup"

// The setup (rules spec, Setup): a random first dealer, the Mission pile shuffled, round 1 dealt; the option of the missions.

describe("a new game", () => {
  it("seats 2 to 8 different players and no other table", () => {
    expect(refusal(() => newState(1))).toBe("INVALID_PLAYERS")
    expect(refusal(() => GAME.setup({ players: Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` })), options: {} }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => GAME.setup({ players: [...players(2), { id: "ann", nickname: "X" }], options: {} }))).toBe("INVALID_PLAYERS")
    for (let n = 2; n <= 8; n++) expect(problems(newState(n))).toEqual([])
  })

  it("deals round 1 with the top Mission card, the dealer betting first (p. 4)", () => {
    const s = newState(4)
    expect(s.round).toBe(1)
    expect(s.stage).toBe("bet")
    expect(s.mission).not.toBeNull()
    const deal = MISSIONS[MISSION_KEYS[s.mission!]!].deal
    expect(s.hands.map((hand) => hand.length)).toEqual([deal, deal, deal, deal])
    expect(s.deck).toHaveLength(56 - 4 * deal)
    expect(GAME.waitingFor!(s)).toEqual([s.seats[s.dealer]])
  })

  it("draws the first dealer at random (reading \"The first dealer\")", () => {
    const dealers = new Set(Array.from({ length: 30 }, (_, i) => newState(5, seedOf(i)).dealer))
    expect(dealers.size).toBeGreaterThan(2)
  })

  it("sorts each hand by number, the Joker last", () => {
    for (let i = 0; i < 10; i++) {
      const s = newState(8, seedOf(i))
      for (const hand of s.hands) {
        const keys = names(s, hand)
        const numbers = keys.filter((key) => key !== "joker").map((key) => Number(key.slice(2)))
        expect(numbers).toEqual([...numbers].sort((a, b) => a - b))
        if (keys.includes("joker")) expect(keys.at(-1)).toBe("joker")
      }
    }
  })

  it("gives the same game for the same seed, and opens the log with the round", () => {
    expect(newState(3, seedOf(4))).toEqual(newState(3, seedOf(4)))
    const { events } = setupStep({ players: players(3), seed: seedOf(4) })
    expect(events.map((entry) => entry.event.kind)).toEqual(["round"])
  })
})

describe("the option of the missions", () => {
  it("plays every mission by default", () => {
    expect(newState(3).options).toEqual({ missions: "all" })
    const seen = new Set(Array.from({ length: 60 }, (_, i) => MISSIONS[MISSION_KEYS[newState(3, seedOf(i)).mission!]!].expert))
    expect(seen).toEqual(new Set([true, false]))
  })

  it("plays the standard missions only", () => {
    for (let i = 0; i < 40; i++) expect(MISSIONS[MISSION_KEYS[newState(3, seedOf(i), { missions: "standard" }).mission!]!].expert).toBe(false)
  })

  it("plays no mission, five cards each round (p. 4)", () => {
    const s = newState(4, seedOf(1), { missions: "none" })
    expect(s.mission).toBeNull()
    expect(s.hands.every((hand) => hand.length === 5)).toBe(true)
    expect(viewOf(s, "ann").mission).toBeNull()
  })

  it("shuffles the pile anew once every card of it was turned over (reading \"The end of the Mission pile\")", () => {
    const scored = { ...layout({ hands: [[], []], mission: "forehead-1", bets: [0, 0], stage: "scored", sheet: [{ mission: 10, bets: [0, 0], tricks: [0, 1], pilis: [0, 1] }] }), missions: [] }
    const next = act(scored, { type: "deal", playerId: "bob" })
    expect(next.round).toBe(2)
    expect(next.mission).not.toBeNull()
    expect(next.missions).toHaveLength(35)
    expect(new Set([next.mission, ...next.missions]).size).toBe(36)
  })
})
