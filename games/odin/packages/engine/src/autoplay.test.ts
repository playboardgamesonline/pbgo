import { playFor, playOn, waitingPlayers } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import { MAX_PLAYERS, MIN_PLAYERS } from "./setup"
import { handOf, kinds, layout, newState, problems, refusal, seedOf, shorts } from "./test-utils"

// Playing for an absent player (docs/engine/01-the-game/03-turns.md): the whole turn, legal and deterministic, and `NOT_WAITING` for anybody the game does not wait for.

describe("playing for an absent player", () => {
  it("deals the next deal between two deals", () => {
    const between = layout({ hands: { ana: "", bob: "b1", cleo: "g1 g2" }, middle: "r9", turn: "bob", starter: "ana", scores: [[0, 1, 2]] })
    const dealt = autoPlayStep(between, "bob")
    expect(kinds(dealt)).toEqual(["deal"])
    expect(dealt.state.starter).toBe(1)
    expect(problems(dealt.state)).toEqual([])
  })

  it("leads the whole hand when it is all of one colour or one number: the deal ends and the player scores nothing", () => {
    const state = layout({ hands: { ana: "r2 r5 r9" } })
    const played = autoPlayStep(state, "ana")
    expect(kinds(played)).toEqual(["lead", "end"])
    expect(played.state.scores).toEqual([[0, 3, 3]])
  })

  it("leads the card of the lowest number otherwise, the first in hand when two share it", () => {
    expect(handOf(autoPlayFor(layout({ hands: { ana: "r7 b3 g9 k3" } }), "ana"), "ana")).toBe("r7 g9 k3")
  })

  it("plays the set of the most cards the rules allow, the lowest worth among them, and takes back the card of the highest number", () => {
    // on a pair of 2s: a pair worth more, or three cards; three 9s are the most cards, the run of red 1-2-3 is worth less than them
    const state = layout({ hands: { bob: "r1 r2 r3 b9 g9 k9 o5" }, middle: "p2 k2", turn: "bob" })
    const played = autoPlayFor(state, "bob")
    expect(shorts(played, played.middle)).toBe("r3 r2 r1")
    expect(handOf(played, "bob")).toBe("b9 g9 k9 o5 k2")
  })

  it("passes when nothing beats the set in the middle", () => {
    const state = layout({ hands: { bob: "r1 b2" }, middle: "k9", turn: "bob" })
    const passed = autoPlayStep(state, "bob")
    expect(kinds(passed)).toEqual(["pass"])
    expect(passed.state.passes).toBe(1)
  })

  it("takes nothing back when the play empties the hand", () => {
    const state = layout({ hands: { bob: "r9" }, middle: "k4", turn: "bob" })
    expect(kinds(autoPlayStep(state, "bob"))).toEqual(["play", "end"])
  })

  it("refuses anybody the game does not wait for, and anybody at all once the game is over", () => {
    const state = newState(3, seedOf(1))
    const other = state.seats.find((_, seat) => seat !== state.turn)!
    expect(refusal(() => autoPlayFor(state, other))).toBe("NOT_WAITING")
    expect(refusal(() => autoPlayFor(state, "stranger"))).toBe("NOT_WAITING")
    const over = playOn(GAME, state, 20_000)
    expect(GAME.isOver(over)).toBe(true)
    expect(refusal(() => autoPlayFor(over, over.seats[over.turn]!))).toBe("NOT_WAITING")
    expect(refusal(() => playFor(GAME, over, over.seats[0]!))).toBe("NOT_WAITING")
  })

  it("plays the same move for the same state: no random number", () => {
    const state = newState(4, seedOf(6))
    const [first] = waitingPlayers(GAME, state)
    expect(autoPlayStep(state, first!)).toEqual(autoPlayStep(state, first!))
  })

  it("finishes whole games at every table size, with players that never come back, and every state is sound", () => {
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
      for (const seed of [1, 2, 3, 4]) {
        let state = newState(n, seedOf(seed))
        let moves = 0
        while (!GAME.isOver(state) && moves < 20_000) {
          const [next] = waitingPlayers(GAME, state)
          state = playFor(GAME, state, next!)
          moves++
          expect(problems(state), `${n} players, seed ${seed}, move ${moves}`).toEqual([])
        }
        expect(GAME.isOver(state), `${n} players, seed ${seed}`).toBe(true)
        expect(waitingPlayers(GAME, state)).toEqual([])
      }
    }
  })
})
