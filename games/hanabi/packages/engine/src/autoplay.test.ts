import { playFor, playOn } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import type { State } from "./types"
import { discardNames, giveClue, handNames, handOf, heightsOf, layout, newState, problems, refusal, seedOf, turnOf } from "./test-utils"

/** A table where `bob` was told things about his hand: what a test sets up with real information, given by `ana` and `cleo` in their turns. */
function toldBob(spec: Parameters<typeof layout>[0]): State {
  return layout({ players: 3, turn: "bob", ...spec })
}

describe("playing for an absent player", () => {
  it("plays the leftmost card that the information proves playable: every face it can still be fits its firework", () => {
    // bob holds two 1s; ana tells him his 1s: with no firework started, a 1 fits whatever its colour
    let s = layout({ players: 3, turn: "ana", hands: { bob: ["red-3", "white-1", "red-4", "green-1", "blue-2"] } })
    s = giveClue(s, "ana", "bob", { value: 1 })
    const after = autoPlayFor(s, "bob")
    expect(heightsOf(after).white).toBe(1)
    expect(after.mistakes).toBe(0)
  })

  it("does not play a card the information leaves in doubt, whatever its face", () => {
    // bob's 2 is red: a red firework stands at 1, but the white one at 0, and he was told only that it is a 2
    let s = layout({ players: 3, turn: "ana", clues: 7, fireworks: { red: 1 }, hands: { bob: ["white-3", "red-2", "white-4", "green-4", "blue-3"] } })
    s = giveClue(s, "ana", "bob", { value: 2 })
    s = { ...s, turn: 1 }
    const after = autoPlayFor(s, "bob")
    expect(after.mistakes).toBe(0)
    expect(heightsOf(after).red).toBe(1)
    expect(discardNames(after)).toEqual(["blue-3"])
  })

  it("discards the rightmost card that no information pointed out while the lid has room, else the rightmost card", () => {
    let s = toldBob({ clues: 7, hands: { bob: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    expect(discardNames(autoPlayFor(s, "bob"))).toEqual(["green-5"])
    // the green 5 and the yellow 4 were pointed out: the blue 3 goes
    s = layout({ players: 3, turn: "ana", clues: 7, hands: { bob: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    s = giveClue(s, "ana", "bob", { color: "green" })
    s = giveClue({ ...s, turn: 2 }, "cleo", "bob", { color: "yellow" })
    expect(turnOf(s)).toBe("ana")
    s = { ...s, turn: 1 }
    expect(discardNames(autoPlayFor(s, "bob"))).toEqual(["blue-3"])
    // every card pointed out: the rightmost goes
    let all = layout({ players: 2, turn: "ana", clues: 7, hands: { bob: ["white-2", "white-3", "white-4", "white-4", "white-5"] } })
    all = giveClue(all, "ana", "bob", { color: "white" })
    expect(discardNames(autoPlayFor(all, "bob"))).toEqual(["white-5"])
  })

  it("tells the next player the value of their rightmost card when the 8 blue tokens are in the lid", () => {
    const s = toldBob({ clues: 8, hands: { bob: ["white-2", "red-2", "blue-3", "yellow-4", "green-5"], cleo: ["red-1", "red-4", "blue-4", "white-4", "blue-1"] } })
    const { state, events } = autoPlayStep(s, "bob")
    expect(state.clues).toBe(7)
    expect(events[0]!.event).toEqual({ kind: "clue", by: "bob", to: "cleo", value: 1, cards: [handOf(state, "cleo")[0]!.id, handOf(state, "cleo")[4]!.id] })
    expect(handNames(state, "cleo")).toEqual(["red-1", "red-4", "blue-4", "white-4", "blue-1"])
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

  it("finishes a game in which every player is away, at every table size, with no mistake", () => {
    for (let n = 2; n <= 5; n++) {
      for (let i = 0; i < 6; i++) {
        const end = playOn(GAME, newState(n, seedOf(i)), 500)
        expect(GAME.isOver(end), `${n} players, seed ${i}`).toBe(true)
        expect(end.mistakes, `${n} players, seed ${i}`).toBe(0)
        expect(problems(end)).toEqual([])
      }
    }
  })
})
