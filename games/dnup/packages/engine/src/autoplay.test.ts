import { isDeepStrictEqual } from "node:util"
import { playFor, playOn, waitingPlayers } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import { handNames, layout, newState, problems, refusal, seedOf, setNames, viewOf, waiting } from "./test-utils"

describe("playing for an absent player", () => {
  it("plays for the player the game waits for, and refuses anybody else with NOT_WAITING", () => {
    const state = newState(3)
    const [who] = waitingPlayers(GAME, state)
    expect(() => playFor(GAME, state, who!)).not.toThrow()
    for (const other of [...state.seats.filter((id) => id !== who), "stranger", ""]) expect(refusal(() => autoPlayFor(state, other)), other).toBe("NOT_WAITING")
  })

  it("plays the set that sheds the most cards, then the higher value", () => {
    const state = layout({ players: 3, hands: { ana: ["5/2", "5/7", "9/3", "1/7"], bob: ["2/4"], cleo: ["2/4"] }, turn: { player: "ana" } })
    const after = autoPlayFor(state, "ana")
    expect(setNames(after, "ana")).toEqual(["5/2", "5/7"])
    expect(handNames(after, "ana")).toEqual(["9/3", "1/7"])
  })

  it("beats a set when that sheds the most cards, and takes the higher value between two sets of one", () => {
    const state = layout({ players: 3, hands: { ana: ["9/3", "8/2"], bob: ["2/4"], cleo: ["2/4"] }, sets: { bob: ["7/4"] }, turn: { player: "ana" } })
    expect(setNames(autoPlayFor(state, "ana"), "ana")).toEqual(["9/3"])
  })

  it("rotates the hand when no set can be played", () => {
    const state = layout({ players: 3, hands: { ana: ["3/9", "2/8"], bob: ["2/4"], cleo: ["2/4"] }, sets: { bob: ["10/1"] }, turn: { player: "ana" } })
    const after = autoPlayFor(state, "ana")
    expect(handNames(after, "ana")).toEqual(["9/3", "8/2"])
    expect(waiting(after)).toBe("bob")
  })

  it("adds a card to an opponent's set when no set of its own can be played, and never takes one", () => {
    const state = layout({ players: 3, hands: { ana: ["3/9", "2/8"], bob: ["2/4"], cleo: ["2/4"] }, sets: { bob: ["10/1"], cleo: ["2/6", "2/5"] }, turn: { player: "ana" } })
    const after = autoPlayFor(state, "ana")
    expect(setNames(after, "cleo")).toEqual(["2/6", "2/5", "2/8"])
    expect(handNames(after, "ana")).toEqual(["3/9"])
  })

  it("at two players, never plays a set that only sends its own set back into its hand", () => {
    const state = layout({ players: 2, hands: { ana: ["9/1", "3/7"], bob: ["2/4"] }, sets2: { ana: ["5/7"] }, turn: { player: "ana", area: 0 } })
    // the 9 alone sends her own 5 back (it sheds nothing) and the 3 alone is blocked by that 5: she rotates
    const after = autoPlayFor(state, "ana")
    expect(setNames(after, "ana", 0)).toEqual([])
    expect(handNames(after, "ana")).toEqual(["1/9", "7/3"])
    // her turn for Play Area 2 follows, which discards the 5 as it begins
    expect(viewOf(after, null).phase).toEqual({ kind: "turn", player: "ana", area: 1 })
  })

  it("deals the next round when the absent player won the last one", () => {
    const state = layout({ players: 3, hands: { cleo: ["3/7"] }, finishers: ["ana", "bob"], won: { ana: 2, bob: 1 }, rest: "discard" })
    const after = autoPlayFor(state, "ana")
    expect(after.round).toBe(2)
    expect(problems(after)).toEqual([])
  })

  it("is deterministic, and says what it did as `step` does", () => {
    for (let i = 0; i < 10; i++) {
      const state = newState(2 + (i % 4), seedOf(i))
      const [who] = waitingPlayers(GAME, state)
      expect(isDeepStrictEqual(autoPlayFor(state, who!), autoPlayFor(state, who!))).toBe(true)
      expect(autoPlayStep(state, who!).state).toEqual(autoPlayFor(state, who!))
    }
  })

  it("finishes a game in which every player is absent, at every table size, with a sound state all the way", () => {
    for (const n of [2, 3, 4, 5]) {
      for (let i = 0; i < 12; i++) {
        let state = newState(n, seedOf(100 + i))
        for (let move = 0; move < 2000 && !GAME.isOver(state); move++) {
          state = playFor(GAME, state, waitingPlayers(GAME, state)[0]!)
          expect(problems(state), `${n} players, seed ${i}, move ${move}`).toEqual([])
        }
        expect(GAME.isOver(state), `${n} players, seed ${i}`).toBe(true)
        expect(viewOf(state, null).results?.winners).toHaveLength(1)
      }
      expect(GAME.isOver(playOn(GAME, newState(n, seedOf(200)), 2000))).toBe(true)
    }
  })
})
