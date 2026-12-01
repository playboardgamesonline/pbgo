import { playFor, playOn } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { cutAt, holder, kinds, layout, newState, problems, refusal, seedOf, waiting } from "./test-utils"
import type { State } from "./types"

// An absent player (docs/engine/01-the-game/03-turns.md): the server plays their step with `autoPlayFor`, legal, deterministic and complete. The game only ever waits for the holder of the wire cutters,
// whose step is one cut: the first face-down wire of the first player after them clockwise who has one (the reading taken for an absent holder).

/** Five players in the fourth round, after three rounds whose cuts went round the table: bob's wire, cleo's, then bob's again were cut, so bob has no wire left and holds the wire cutters. */
function bobEmptied(): State {
  const round = ["bob", "cleo", "dan", "eva", "ana"].map((from) => ({ from, kind: "safe" as const }))
  return layout({ players: 5, cuts: [...round, ...round, ...round, ...["bob", "cleo", "bob"].map((from) => ({ from, kind: "safe" as const }))] })
}

describe("playing for the holder of the wire cutters", () => {
  it("cuts the first face-down wire of the next player clockwise", () => {
    const state = layout({ players: 5 })
    const after = GAME.autoPlayFor!(state, "ana")
    expect(after.cuts).toEqual([{ seat: 1, wire: state.wires[1]![0] }])
    expect(holder(after)).toBe("bob")
    expect(problems(after)).toEqual([])
  })

  it("goes round the table from the holder, the last seat's next being the first", () => {
    // eva, the last seat, holds the wire cutters since her wire was cut last: she cuts ana's
    const state = layout({ players: 5, cuts: ["bob", "cleo", "dan", "eva"].map((from) => ({ from, kind: "safe" as const })) })
    expect(holder(state)).toBe("eva")
    expect(GAME.autoPlayFor!(state, "eva").cuts.at(-1)!.seat).toBe(0)
  })

  it("passes over a player who has no wire left, and takes the first place that still holds one", () => {
    const state = bobEmptied()
    expect(holder(state)).toBe("bob")
    // bob's next player clockwise is cleo, whose first place was cut: her second is taken
    const once = GAME.autoPlayFor!(state, "bob")
    expect(once.cuts.at(-1)).toEqual({ seat: 2, wire: state.wires[2]![1] })
    // bob cuts a wire of ana instead: ana's next player clockwise is bob, who has none, so it is cleo
    const ana = cutAt(state, "ana", 0)
    expect(holder(ana)).toBe("ana")
    expect(GAME.autoPlayFor!(ana, "ana").cuts.at(-1)!.seat).toBe(2)
  })

  it("says what it did, as a move does: the cut, and what follows it", () => {
    const stepped = GAME.autoPlayStep!(layout({ players: 5 }), "ana")
    expect(kinds(stepped)).toEqual(["cut"])
    expect(stepped.state).toEqual(GAME.autoPlayFor!(layout({ players: 5 }), "ana"))
  })

  it("is deterministic: the same state gives the same state, and draws no random number for a cut", () => {
    const state = newState(6, seedOf(3))
    expect(GAME.autoPlayFor!(state, holder(state))).toEqual(GAME.autoPlayFor!(state, holder(state)))
    expect(GAME.autoPlayFor!(state, holder(state)).rng).toBe(state.rng)
  })

  it("plays for the player the game waits for only: anybody else, and anybody once the game is over, is refused with NOT_WAITING", () => {
    const state = layout({ players: 5 })
    for (const other of ["bob", "zed"]) expect(refusal(() => playFor(GAME, state, other)), other).toBe("NOT_WAITING")
    expect(refusal(() => GAME.autoPlayFor!(state, "bob"))).toBe("NOT_WAITING")
    const played = playFor(GAME, state, "ana")
    expect(refusal(() => playFor(GAME, played, "ana"))).toBe("NOT_WAITING")
    const over = playOn(GAME, state)
    expect(GAME.isOver(over)).toBe(true)
    expect(refusal(() => playFor(GAME, over, holder(over)))).toBe("NOT_WAITING")
  })

  it("ends a table where everybody is absent, at every size", () => {
    for (let n = 4; n <= 8; n++) {
      for (const i of [1, 2, 3]) {
        const over = playOn(GAME, newState(n, seedOf(10 * n + i)), 100)
        expect(GAME.isOver(over), `${n} players, seed ${i}`).toBe(true)
        expect(waiting(over)).toEqual([])
        expect(problems(over), `${n} players, seed ${i}`).toEqual([])
      }
    }
  })
})
