import { simulate, takeBackProblems } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { discsOf, movesOf, seatsOf } from "./machine"
import type { Action, State } from "./types"

// A move that its player may take back (`GAME.takeBack`) must have told nobody anything: whole games are played at random and each such move is checked against what its player could see before it.

function randomAction(state: State, rng: () => number, playerId: string): Action {
  const seat = seatsOf(state).indexOf(playerId)
  const moves = movesOf(state, seat)!
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length)]!
  const { hand } = state.players[seat]!
  const actions: Action[] = []
  if (moves.place) actions.push({ type: "place", playerId, disc: pick(hand) })
  if (moves.bid) actions.push({ type: "bid", playerId, amount: moves.bid.min })
  if (moves.pass) actions.push({ type: "pass", playerId })
  if (moves.flip.length) actions.push({ type: "flip", playerId, owner: pick(moves.flip) })
  if (moves.discard) actions.push({ type: "discard", playerId, disc: pick(discsOf(state.players[seat]!)) })
  if (moves.starter.length) actions.push({ type: "starter", playerId, starter: pick(moves.starter) })
  return pick(actions)
}

describe("a move taken back", () => {
  it("never shows a disc its player had not seen", () => {
    const allowed = new Set<string>()
    for (let players = GAME.minPlayers; players <= GAME.maxPlayers; players++) {
      for (let seed = 0; seed < 5; seed++) {
        const run = simulate<State, Action, unknown>(GAME, {
          state: GAME.setup({ players: Array.from({ length: players }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` })), options: {}, seed }),
          seed,
          randomAction,
          clock: { start: 1_700_000_000_000, perMove: 2_000 },
          onMove: ({ at, before, action, after, how }) => {
            if (how !== "action" || !action || !GAME.takeBack!(before, action, after)) return
            allowed.add(action.type)
            expect(takeBackProblems(GAME, { before, action, after, players: seatsOf(before) }), at).toEqual([])
          },
        })
        expect(run.problems).toEqual([])
      }
    }
    // the moves the rule lets through: never a disc turned over or lost
    expect([...allowed].sort()).toEqual(["bid", "pass", "place"])
  }, 60_000)
})
