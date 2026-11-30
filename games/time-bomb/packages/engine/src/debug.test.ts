import { describe, expect, it } from "vitest"
import { plainestCut } from "./autoplay"
import { ROUNDS, wiresAt } from "./catalogue"
import { debugCommands } from "./debug"
import { GAME } from "./game"
import { counted, cutKinds, holder, kindOf, newState, problems, seedOf, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

// The debug panel: development only. Each command is a function of a state, and leaves a state the rules could have reached.

const run = (command: string, state: State) => debugCommands[command]!(state)

/** The kind of the wire the next `turn` would cut. */
const nextKind = (state: State) => {
  const next = plainestCut(state)!
  return kindOf(state, state.wires[next.seat]![next.place]!)
}

/** Every wire of the table is where the rules could have put it, and none was made up. */
const sound = (state: State) => {
  expect(problems(state)).toEqual([])
  const placed = [...state.wires.flat().filter((id): id is number => id !== null), ...state.cuts.map((cut) => cut.wire)]
  expect(counted(state, placed)).toEqual({ ...wiresAt(state.seats.length) })
}

describe("the commands that play", () => {
  it("`turn` makes the holder cut, as an absent player would: the wire cutters move on", () => {
    const state = newState(5, seedOf(2))
    const after = run("turn", state)
    expect(after.cuts).toHaveLength(1)
    expect(waiting(after)).not.toEqual(waiting(state))
    sound(after)
  })

  it("`round` plays the round out: the next round is dealt, or the game is over", () => {
    for (let n = 4; n <= 8; n++) {
      const state = newState(n, seedOf(n))
      const after = run("round", state)
      expect(GAME.isOver(after) || viewOf(after, null).round === 2, `${n} players`).toBe(true)
      sound(after)
    }
  })

  it("`over` plays the game to the end: there are results", () => {
    for (let n = 4; n <= 8; n++) {
      const after = run("over", newState(n, seedOf(n)))
      expect(GAME.isOver(after), `${n} players`).toBe(true)
      expect(GAME.view(after, null).results, `${n} players`).not.toBeNull()
      sound(after)
    }
  })
})

describe("the rigs", () => {
  it("`bombNext` lays the bomb where the next cut goes: the next `turn` ends the game for the Moriarty team", () => {
    for (const i of [1, 2, 3, 4]) {
      const rigged = run("bombNext", newState(6, seedOf(i)))
      expect(nextKind(rigged), `seed ${i}`).toBe("bomb")
      sound(rigged)
      expect(viewOf(run("turn", rigged), null).phase, `seed ${i}`).toEqual({ kind: "over", winner: "moriarty", how: "exploded" })
    }
  })

  it("`defusingNext` lays a defusing wire where the next cut goes", () => {
    const rigged = run("defusingNext", newState(4, seedOf(5)))
    expect(nextKind(rigged)).toBe("defusing")
    sound(rigged)
    expect(viewOf(run("turn", rigged), null).defused).toBe(1)
  })

  it("`roundEnd` leaves one cut in the round: the next one deals the next round", () => {
    const rigged = run("roundEnd", newState(7, seedOf(6)))
    expect(viewOf(rigged, null).cutThisRound).toBe(6)
    expect(GAME.isOver(rigged)).toBe(false)
    sound(rigged)
    expect(viewOf(run("turn", rigged), null).round).toBe(2)
  })

  it("`lastDefusing` leaves one defusing wire to find, where the next cut goes: the next `turn` wins the game for the Sherlock team", () => {
    for (let n = 4; n <= 8; n++) {
      const rigged = run("lastDefusing", newState(n, seedOf(10 + n)))
      expect(viewOf(rigged, null).defused, `${n} players`).toBe(wiresAt(n).defusing - 1)
      expect(nextKind(rigged), `${n} players`).toBe("defusing")
      expect(cutKinds(rigged)).not.toContain("bomb")
      sound(rigged)
      expect(viewOf(run("turn", rigged), null).phase, `${n} players`).toEqual({ kind: "over", winner: "sherlock", how: "defused" })
    }
  })

  it("`lastCut` brings the game to the last cut of the fourth round, a wire that ends it by the clock where it goes: the next `turn` ends the game for the Moriarty team", () => {
    for (let n = 4; n <= 8; n++) {
      const rigged = run("lastCut", newState(n, seedOf(20 + n)))
      expect(rigged.cuts, `${n} players`).toHaveLength(ROUNDS * n - 1)
      expect(nextKind(rigged), `${n} players`).not.toBe("bomb")
      sound(rigged)
      expect(viewOf(run("turn", rigged), null).phase, `${n} players`).toEqual({ kind: "over", winner: "moriarty", how: "time" })
    }
  })

  it("never move a role, and swap wires between face-down places only: the wires cut stay where they are", () => {
    const state = run("turn", newState(5, seedOf(7)))
    for (const command of ["bombNext", "defusingNext"]) {
      const rigged = run(command, state)
      expect(rigged.roles, command).toEqual(state.roles)
      expect(rigged.cuts, command).toEqual(state.cuts)
      expect(holder(rigged), command).toBe(holder(state))
    }
  })

  it("change nothing once the game is over", () => {
    const over = run("over", newState(5, seedOf(8)))
    for (const command of Object.keys(debugCommands)) expect(run(command, over), command).toEqual(over)
  })
})
