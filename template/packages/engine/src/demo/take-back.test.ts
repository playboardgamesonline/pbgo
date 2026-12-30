import { simulate, takeBackProblems } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { demo } from "./game"
import type { Action, State } from "./types"

// A move that its player may take back (`GAME.takeBack`) must have told nobody anything: whole games are played at random and each such move is checked against what its player could see before it.

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nickname: `J${i}` }))
/** The cards a viewer is shown */
const shown = (state: State, viewer: string | null) => {
  const view = demo.view(state, viewer)
  return [...(view.me?.hand ?? []), ...view.trick.map(({ card }) => card), ...(view.lastTrick?.cards.map(({ card }) => card) ?? [])].map(({ id }) => id)
}

describe("a move taken back", () => {
  it("never shows a card its player had not seen", () => {
    const allowed = new Set<string>()
    for (let n = demo.minPlayers; n <= demo.maxPlayers; n++) {
      for (let seed = 0; seed < 3; seed++) {
        const seats = players(n)
        const run = simulate<State, Action, unknown>(demo, {
          state: demo.setup({ players: seats, options: {}, seed }),
          seed,
          randomAction: (state, rng, playerId) => {
            const { hand } = state.players.find(({ id }) => id === playerId)!
            return state.phase === "bidding" ? { type: "bid", playerId, amount: Math.floor(rng() * (hand.length + 1)) } : { type: "playCard", playerId, cardId: hand[Math.floor(rng() * hand.length)]!.id }
          },
          clock: { start: 1_700_000_000_000, perMove: 2_000 },
          onMove: ({ at, before, action, after, how }) => {
            if (how !== "action" || !action || !demo.takeBack!(before, action, after)) return
            allowed.add(action.type)
            expect(takeBackProblems(demo, { before, action, after, players: seats.map(({ id }) => id) }), at).toEqual([])
            const known = shown(before, action.playerId)
            for (const viewer of [...seats.map(({ id }) => id), null]) {
              const seen = [...known, ...shown(before, viewer)]
              expect(shown(after, viewer).filter((card) => !seen.includes(card)), at).toEqual([])
            }
          },
        })
        expect(run.problems).toEqual([])
      }
    }
    // the moves the rule lets through, so that a rule that lets none through does not pass
    expect([...allowed]).toEqual(["playCard"])
  }, 60_000)
})
