import { playFor, playOn } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import { discardNames, handNames, layout, newState, problems, refusal, seedOf, turnOf } from "./test-utils"

describe("playing for an absent player", () => {
  it("discards the card at the right end of their hand, the one that came first, while the lid has room", () => {
    const s = layout({ players: 2, turn: "ana", clues: 7, hands: { ana: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    const after = autoPlayFor(s, "ana")
    expect(discardNames(after)).toEqual(["green-5"])
    expect(handNames(after, "ana").slice(1)).toEqual(["white-1", "red-2", "blue-3", "yellow-4"])
    expect(after.clues).toBe(8)
  })

  it("plays the card at the left end of their hand when the 8 blue tokens are in the lid", () => {
    const s = layout({ players: 2, turn: "ana", clues: 8, hands: { ana: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    const after = autoPlayFor(s, "ana")
    expect(after.fireworks[0]).toHaveLength(1)
    expect(turnOf(after)).toBe("bob")
  })

  it("refuses anybody the game does not wait for with NOT_WAITING", () => {
    const s = layout({ players: 3, turn: "bob" })
    expect(refusal(() => autoPlayFor(s, "ana"))).toBe("NOT_WAITING")
    expect(refusal(() => playFor(GAME, s, "cleo"))).toBe("NOT_WAITING")
    expect(refusal(() => autoPlayFor(s, "zoe"))).toBe("NOT_WAITING")
  })

  it("plays the same for the same state, and says what it played", () => {
    const s = newState(4, seedOf(2))
    expect(autoPlayFor(s, turnOf(s))).toEqual(autoPlayFor(s, turnOf(s)))
    expect(autoPlayStep(s, turnOf(s)).state).toEqual(autoPlayFor(s, turnOf(s)))
    expect(autoPlayStep(s, turnOf(s)).events.length).toBeGreaterThan(0)
  })

  it("finishes a game in which every player is away, at every table size", () => {
    for (let n = 2; n <= 5; n++) {
      for (let i = 0; i < 6; i++) {
        const end = playOn(GAME, newState(n, seedOf(i)), 500)
        expect(GAME.isOver(end), `${n} players, seed ${i}`).toBe(true)
        expect(problems(end)).toEqual([])
      }
    }
  })
})
