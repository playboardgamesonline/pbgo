import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { newState, problems, seedOf } from "./test-utils"

const debug = GAME.debug!

describe("the debug commands", () => {
  it("play a move, a round and the game out", () => {
    const s = newState(7, seedOf(3))
    expect(debug.turn!(s).phase).toBe("vote")
    const round = debug.round!(s)
    expect(round.phase === "nominate" || round.phase === "over").toBe(true)
    expect(round).not.toEqual(s)
    expect(GAME.isOver(debug.over!(s))).toBe(true)
  })

  it("elect a government, or fail one", () => {
    const s = newState(6, seedOf(4))
    expect(debug.elect!(s).phase === "president" || debug.elect!(s).phase === "over").toBe(true)
    expect(debug.fail!(s).tracker).toBe(1)
  })

  it("reach the danger zone, the veto and the last Liberal Policy with legal moves", () => {
    for (let i = 0; i < 6; i++) {
      const s = newState(5 + i, seedOf(i))
      const danger = debug.dangerZone!(s)
      expect(danger.fascist.length >= 3 || GAME.isOver(danger)).toBe(true)
      const veto = debug.vetoUnlocked!(s)
      expect(veto.fascist.length >= 5 || GAME.isOver(veto)).toBe(true)
      const liberal = debug.liberalLast!(s)
      expect(liberal.liberal.length >= 4 || GAME.isOver(liberal)).toBe(true)
      for (const rigged of [danger, veto, liberal]) expect(problems(rigged)).toEqual([])
    }
  })

  it("leave a game that is over as it is", () => {
    const over = debug.over!(newState(5, seedOf(2)))
    for (const command of Object.values(debug)) expect(command!(over)).toEqual(over)
  })
})
