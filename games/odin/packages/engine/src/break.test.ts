import { describe, expect, it } from "vitest"
import { ROUND_BREAK_SECONDS } from "@pbgo/engine-kit"
import { GAME } from "./game"
import { COUNT_SECONDS, type State } from "./types"

const PLAYERS = ["ana", "bob", "cleo"].map((id) => ({ id, nickname: id }))
const waiting = (state: State) => GAME.waitingFor!(state)
const AT = 1_000_000

/** Plays the table out with the engine's own moves, stamped with a time, until a deal ends */
function toTheBreak(): State {
  let state = GAME.setup({ players: PLAYERS, options: {}, seed: 7 })
  for (let i = 0; i < 2_000; i++) {
    const [next] = waiting(state)
    if (next === undefined) return state
    state = GAME.autoPlayFor!(state, next, AT)
  }
  throw new Error("no deal ended")
}

describe("the break between two deals", () => {
  it("waits for nobody once a deal ends at a known time, and gives the clock its end", () => {
    const state = toTheBreak()
    expect(GAME.isOver(state)).toBe(false)
    expect(GAME.view(state, null).phase.kind).toBe("between")
    expect(waiting(state)).toEqual([])
    const due = GAME.nextDeadline!(state)
    expect(due?.at).toBe(AT + (COUNT_SECONDS + ROUND_BREAK_SECONDS) * 1000)
  })

  it("deals the next deal when the clock plays its action, and no player can", () => {
    const state = toTheBreak()
    const due = GAME.nextDeadline!(state)!
    expect(() => GAME.step!(state, { type: "nextRound", playerId: "ana", at: due.at } as never)).toThrow()
    const dealt = GAME.step!(state, due.action).state
    expect(GAME.view(dealt, null).phase.kind).toBe("lead")
    expect(GAME.view(dealt, null).deal).toBe(GAME.view(state, null).deal + 1)
    expect(GAME.nextDeadline!(dealt)).toBeNull()
    expect(waiting(dealt)).toHaveLength(1)
  })

  it("deals at once in a step that has no time", () => {
    let state = GAME.setup({ players: PLAYERS, options: {}, seed: 7 })
    for (let i = 0; i < 2_000 && GAME.view(state, null).scores.length === 0; i++) state = GAME.autoPlayFor!(state, waiting(state)[0]!)
    expect(GAME.view(state, null).scores).toHaveLength(1)
    expect(GAME.isOver(state) || GAME.view(state, null).phase.kind === "lead").toBe(true)
  })
})
