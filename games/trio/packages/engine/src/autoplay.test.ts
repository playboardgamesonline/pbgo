import { playFor, playOn } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it, vi } from "vitest"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import { fromHand, fromPlace, handNumbers, kinds, layout, newState, problems, refusal, seedOf, shownNumbers, trioNumbersOf, turnOf, waiting } from "./test-utils"

describe("playing for an absent player", () => {
  it("refuses anybody the game does not wait for with NOT_WAITING", () => {
    const state = newState(3)
    const other = state.seats.find((id) => id !== turnOf(state))!
    expect(refusal(() => autoPlayFor(state, other))).toBe("NOT_WAITING")
    expect(refusal(() => playFor(GAME, state, "zoe"))).toBe("NOT_WAITING")
  })

  it("plays the whole turn at once, two or three cards, until it fails or takes a trio: the next player is waited for, or nobody", () => {
    for (let i = 0; i < 30; i++) {
      const state = newState(3 + (i % 4), seedOf(i), i % 2 === 1)
      const player = turnOf(state)
      const result = autoPlayStep(state, player)
      const reveals = kinds(result).filter((kind) => kind === "reveal").length
      expect(reveals).toBeGreaterThanOrEqual(2)
      expect(reveals).toBeLessThanOrEqual(3)
      expect(kinds(result).at(-1)).toMatch(/^(miss|trio|end)$/)
      expect(waiting(result.state)).not.toContain(player)
      expect(problems(result.state)).toEqual([])
    }
  })

  it("finishes a turn its player had begun", () => {
    const begun = fromPlace(layout({ hands: { ana: [6, 6, 9], bob: [1], cleo: [12] }, middle: [6, 3] }), "ana", 0)
    const state = autoPlayFor(begun, "ana")
    expect(trioNumbersOf(state, "ana")).toEqual([6])
    expect(turnOf(state)).toBe("bob")
  })

  it("starts with what it holds: three of a number at an end of its own hand is a trio it takes (FAQ 2)", () => {
    const state = layout({ hands: { ana: [4, 4, 4, 9], bob: [1], cleo: [12] }, middle: [2, 3] })
    const after = autoPlayFor(state, "ana")
    expect(trioNumbersOf(after, "ana")).toEqual([4])
    expect(handNumbers(after, "ana")).toEqual([9])
  })

  it("uses what everybody saw when its turn began, the cards of the turn that failed, before they go back (reading 6)", () => {
    // Bob saw Ana's turn fail on a 5 at place 0 and a 9 at place 1; he holds two 5s at his lowest end
    const table = layout({ turn: "ana", hands: { ana: [1, 12], bob: [5, 5, 10], cleo: [2, 7] }, middle: [5, 9, 3, 8] })
    const failedTurn = fromPlace(fromPlace(table, "ana", 0), "ana", 1)
    expect(shownNumbers(failedTurn)).toEqual([5, 9])
    const after = autoPlayStep(failedTurn, "bob")
    expect(kinds(after)).toEqual(["reveal", "reveal", "reveal", "trio"])
    expect(trioNumbersOf(after.state, "bob")).toEqual([5])
  })

  it("never guesses a card it knows to be another number than the one on show", () => {
    // Ana holds a 3 and a 9: the 3 at her lowest end goes first, then she knows that the 9 left in her hand is no 3, and guesses elsewhere
    for (let i = 0; i < 20; i++) {
      const state = layout({ seed: seedOf(i), hands: { ana: [3, 9], bob: [1, 3], cleo: [2, 3] }, middle: [6, 7, 10] })
      const result = autoPlayStep(state, "ana")
      const own = result.events.filter(({ event }) => event.kind === "reveal" && "player" in event.from && event.from.player === "ana")
      expect(own, `seed ${i}`).toHaveLength(1)
    }
  })

  it("gives the same turn for the same state, and calls no Math.random", () => {
    const dealt = newState(5, seedOf(6))
    const state = fromHand(dealt, turnOf(dealt), turnOf(dealt), "lowest")
    const random = vi.spyOn(Math, "random")
    const once = autoPlayStep(state, turnOf(state))
    expect(autoPlayStep(state, turnOf(state))).toEqual(once)
    expect(autoPlayStep(reorderKeys(state), turnOf(state))).toEqual(once)
    expect(random).not.toHaveBeenCalled()
    random.mockRestore()
  })

  for (const spicy of [false, true]) {
    it(`ends a table of absent players at 3 to 6 players in the ${spicy ? "Spicy" : "Simple"} mode, in a few hundred turns at the most`, () => {
      for (const n of [3, 4, 5, 6]) {
        for (let i = 0; i < 12; i++) {
          const end = playOn(GAME, newState(n, seedOf(i), spicy), 600)
          expect(GAME.isOver(end), `${n} players, seed ${i}`).toBe(true)
          expect(problems(end)).toEqual([])
        }
      }
    })
  }
})
