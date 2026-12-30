import { simulate, takeBackProblems } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { canPlay, neededOf, topOf } from "./machine"
import { type Action, PILES, type State, valueOf } from "./types"

// A move that its player may take back (`GAME.takeBack`) must have told nobody anything: whole games are played at random and each such move is checked against what its player could see before it.

function randomAction(state: State, rng: () => number, playerId: string): Action {
  if (state.phase === "start") return { type: "start", playerId }
  const { hand } = state.players.find(({ id }) => id === playerId)!
  const actions: Action[] = hand.flatMap((card) => PILES.flatMap((_, pile): Action[] => (canPlay(valueOf(card), topOf(state, pile), pile) ? [{ type: "play", playerId, card, pile }] : [])))
  if (state.laid >= neededOf(state)) actions.push({ type: "endTurn", playerId })
  return actions[Math.floor(rng() * actions.length)]!
}

describe("a move taken back", () => {
  it("is a card laid during a turn, and never shows a card its player had not seen", () => {
    const allowed = new Set<string>()
    for (let players = GAME.minPlayers; players <= GAME.maxPlayers; players++) {
      for (let seed = 0; seed < 5; seed++) {
        const seats = Array.from({ length: players }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
        const run = simulate<State, Action, unknown>(GAME, {
          state: GAME.setup({ players: seats, options: {}, seed }),
          seed,
          randomAction,
          onMove: ({ at, before, action, after, how }) => {
            if (how !== "action" || !action || !GAME.takeBack!(before, action, after)) return
            allowed.add(action.type)
            expect(takeBackProblems(GAME, { before, action, after, players: seats.map(({ id }) => id) }), at).toEqual([])
          },
        })
        expect(run.problems).toEqual([])
      }
    }
    expect([...allowed]).toEqual(["play"])
  }, 60_000)
})
