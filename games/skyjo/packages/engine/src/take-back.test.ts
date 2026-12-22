import { simulate, takeBackProblems } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { faceOf } from "./machine"
import { newState, randomAction, seedOf } from "./test-utils"
import type { Action, State } from "./types"

// A move that its player may take back (`GAME.takeBack`) must have told nobody anything: whole games are played at random and each such move is checked against what its player could see before it.

describe("a move taken back", () => {
  it("never shows a card its player had not seen", () => {
    const allowed = new Set<string>()
    for (let players = GAME.minPlayers; players <= GAME.maxPlayers; players++) {
      for (let seed = 0; seed < 3; seed++) {
        const run = simulate<State, Action, unknown>(GAME, {
          state: newState(players, seedOf(seed)),
          seed,
          randomAction: (state, rng) => randomAction(state, rng),
          clock: { start: 1_700_000_000_000, perMove: 2_000 },
          onMove: ({ at, before, action, after, how }) => {
            if (how !== "action" || !action) return
            if (GAME.takeBack!(before, action, after)) allowed.add(action.type)
            expect(takeBackProblems(GAME, { before, action, after, players: before.seats, open: before.discard.map((card) => faceOf(before, card).type) }), at).toEqual([])
          },
        })
        expect(run.problems).toEqual([])
      }
    }
    // the moves the rule lets through, so that a rule that lets none through does not pass
    expect([...allowed].sort()).toEqual(["discard", "place", "take"])
  }, 60_000)
})
