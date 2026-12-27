import type { Rng } from "@pbgo/engine-kit"
import { deepFreeze, simulate } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./flow"
import { GAME } from "./game"
import { afterPutBack, endOf, failed } from "./machine"
import { results } from "./results"
import type { Action, End, State, TrioEvent } from "./types"
import { TRIO_ERROR_CODES } from "./types"
import { handNumbers, legalSources, newState, numberIn, problems, randomAction, refusal, seatIn, seedOf, shownNumbers, trioNumbersOf, turnOf, viewLeaks } from "./test-utils"

/**
 * Whole games at every table size and in both modes, played by a mix of players: random legal cards, a player who sees through the cards (so that games also
 * end the quick way), and a third of the seats away, played for. After every move the invariants of the rules hold, a stored copy of the state plays the same,
 * and now and then junk is sent and refused. At the end the winner and the goal are found again from the numbers of the trios, with the rules of the leaflet
 * written a second time here, on purpose.
 */

// The connected numbers, written again from the bottom corners of the faces (leaflet p. 1)
const PRINTED: Record<number, number[]> = { 1: [6, 8], 2: [5, 9], 3: [4, 10], 4: [3, 11], 5: [2, 12], 6: [1], 7: [], 8: [1], 9: [2], 10: [3], 11: [4], 12: [5] }

/** The goal a player's trios reach (leaflet pp. 1, 5), written again: the 7 trio, else three trios (Simple), else two connected ones (Spicy). */
function goalAgain(numbers: readonly number[], spicy: boolean): string | null {
  if (numbers.includes(7)) return "sevens"
  if (!spicy) return numbers.length >= 3 ? "trios" : null
  return numbers.some((a) => numbers.some((b) => PRINTED[a]!.includes(b))) ? "connected" : null
}

/** A card of the number on show that the player can reach, seen through the table, else a card at random. */
function knowingAction(state: State, rng: Rng): Action {
  const playerId = turnOf(state)
  const table = afterPutBack(state)
  const numberAt = (source: ReturnType<typeof legalSources>[number]): number =>
    numberIn(state, "place" in source ? table.middle[source.place]! : endOf(table.hands[seatIn(state, source.target)]!, source.end)!)
  const onShow = failed(state) ? undefined : shownNumbers(state)[0]
  const matching = onShow === undefined ? [] : legalSources(state).filter((source) => numberAt(source) === onShow)
  if (matching.length === 0) return randomAction(state, rng)
  return { type: "reveal", playerId, ...matching[Math.floor(rng() * matching.length)]! } as Action
}

function junk(state: State): void {
  const playerId = turnOf(state)
  const actions: Record<string, unknown>[] = [
    { type: "reveal", playerId, place: "1" },
    { type: "reveal", playerId, place: -3 },
    { type: "reveal", playerId, place: 2.5 },
    { type: "reveal", playerId, place: {} },
    { type: "reveal", playerId, target: playerId, end: "middle" },
    { type: "reveal", playerId, target: playerId, end: null },
    { type: "reveal", playerId, target: ["ana"], end: "lowest" },
    { type: "reveal", playerId, target: "nobody", end: "highest" },
    { type: "reveal", playerId, place: 0, target: playerId, end: "lowest" },
  ]
  const frozen = deepFreeze(structuredClone(state))
  for (const action of actions) {
    const code = refusal(() => step(frozen, action as Action))
    expect(TRIO_ERROR_CODES as readonly string[], JSON.stringify(action)).toContain(code)
  }
}

type Played = { state: State; moves: number; misses: number; trios: number }

/** One whole game, played by the kit's `simulate`: a third of the moves come from a player who sees through the cards, and a share of them are played for a player who is away. */
function play(n: number, spicy: boolean, i: number): Played {
  let misses = 0
  let trios = 0
  const run = simulate<State, Action, TrioEvent>(GAME, {
    state: newState(n, seedOf(i), spicy),
    seed: seedOf(100 + i),
    label: `${n} players, game ${i}`,
    maxMoves: 4000,
    away: 0.2,
    randomAction: (state, rng) => (rng() < 0.35 ? knowingAction(state, rng) : randomAction(state, rng)),
    onMove: ({ index, at, before, after }) => {
      expect(problems(after), at).toEqual([])
      expect(viewLeaks(after), at).toEqual([])
      if (after.turn !== before.turn && after.shown.length > 0) misses++
      if (after.won.flat().length > before.won.flat().length) trios++
      if (index % 37 === 5 && !GAME.isOver(after)) junk(after)
    },
  })
  expect(run.problems).toEqual([])
  return { state: run.state, moves: run.moves, misses, trios }
}

describe("whole games (leaflet pp. 2–5)", () => {
  for (const spicy of [false, true]) {
    for (const n of [3, 4, 5, 6]) {
      it(`end at ${n} players in the ${spicy ? "Spicy" : "Simple"} mode, sound after every move, with the winner and the goal the leaflet gives`, () => {
        let misses = 0
        let trios = 0
        for (let i = 0; i < 6; i++) {
          const played = play(n, spicy, i)
          const { state } = played
          misses += played.misses
          trios += played.trios
          expect(GAME.isOver(state), `game ${i} did not end in ${played.moves} moves`).toBe(true)
          const winner = turnOf(state)
          const final = results(state)!
          expect(final.winners).toEqual([winner])
          expect(final.goal).toBe(goalAgain(trioNumbersOf(state, winner), spicy))
          for (const id of state.seats) {
            expect(goalAgain(trioNumbersOf(state, id), spicy) !== null, id).toBe(id === winner)
            const row = final.players.find((player) => player.playerId === id)!
            // the winner first, then the others by the trios they won, a tie sharing a place
            const ahead = state.seats.filter((other) => other === winner || trioNumbersOf(state, other).length > trioNumbersOf(state, id).length).length
            expect(row.rank).toBe(id === winner ? 1 : 1 + ahead)
            expect(row.total).toBe(trioNumbersOf(state, id).length)
            expect(row.detail.map((line) => line.values?.number)).toEqual(trioNumbersOf(state, id))
            expect(handNumbers(state, id)).toEqual([...handNumbers(state, id)].sort((a, b) => a - b))
          }
        }
        expect(misses).toBeGreaterThan(0)
        expect(trios).toBeGreaterThan(0)
        // Whole games checked after every move: more than the default five seconds on a busy machine
      }, 120_000)
    }
  }

  it("refuses every move once the game is over, whoever sends it", () => {
    const { state } = play(4, false, 9)
    for (const playerId of [...state.seats, "zoe"]) {
      for (const end of ["lowest", "highest"] as End[]) expect(refusal(() => step(state, { type: "reveal", playerId, target: playerId, end }))).toBe("GAME_OVER")
    }
  })
})
