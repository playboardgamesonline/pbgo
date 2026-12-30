import { simulate, takeBackProblems } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { players, randomAction, seedOf } from "./test-utils"
import type { Action, State } from "./types"

// A move that its player may take back (`GAME.takeBack`) must have told nobody anything: whole games are played at random and each such move is checked against what its player could see before it.

describe("a move taken back", () => {
  it("never shows a card its player had not seen", () => {
    const allowed = new Set<string>()
    for (let n = GAME.minPlayers; n <= GAME.maxPlayers; n++) {
      for (let seed = 0; seed < 12; seed++) {
        const run = simulate<State, Action, unknown>(GAME, {
          state: GAME.setup({ players: players(n), options: {}, seed: seedOf(seed) }),
          seed,
          randomAction: (state, rng) => randomAction(state, rng),
          clock: { start: 1_700_000_000_000, perMove: 2_000 },
          onMove: ({ at, before, action, after, how }) => {
            if (how !== "action" || !action || !GAME.takeBack!(before, action, after)) return
            allowed.add(`${before.stage.kind}:${action.type}`)
            expect(takeBackProblems(GAME, { before, action, after, players: before.seats }), at).toEqual([])
          },
        })
        expect(run.problems).toEqual([])
      }
    }
    // the moves the rule lets through: never a card shown or exchanged
    expect([...allowed].sort()).toEqual(["absolute:absolute", "betrayal-give:choose", "betrayal:take", "jealousy:take", "law:law", "luck:choose", "play:play", "secret:secret", "wrath:take"])
  }, 60_000)
})
