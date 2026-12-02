import { type Rng, createRng } from "@pbgo/engine-kit"
import { deepFreeze, reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { autoPlayFor } from "./autoplay"
import { GAME } from "./game"
import { afterPutBack, endOf, failed } from "./machine"
import { results } from "./results"
import type { Action, End, State } from "./types"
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

function play(n: number, spicy: boolean, i: number): Played {
  const rng = createRng(seedOf(100 + i))
  let state = newState(n, seedOf(i), spicy)
  const away = new Set(state.seats.filter((_, seat) => seat % 3 === 2))
  let moves = 0
  let misses = 0
  let trios = 0
  for (; moves < 4000 && !GAME.isOver(state); moves++) {
    const player = turnOf(state)
    let next: State
    if (away.has(player) && rng() < 0.6) next = autoPlayFor(state, player)
    else {
      const action = rng() < 0.35 ? knowingAction(state, rng) : randomAction(state, rng)
      next = step(state, action).state
      expect(step(reorderKeys(state), action).state, `${n} players, game ${i}, move ${moves}`).toEqual(next)
    }
    expect(problems(next), `${n} players, game ${i}, move ${moves}`).toEqual([])
    expect(viewLeaks(next), `${n} players, game ${i}, move ${moves}`).toEqual([])
    if (next.turn !== state.turn && next.shown.length > 0) misses++
    if (next.won.flat().length > state.won.flat().length) trios++
    if (moves % 37 === 5) junk(next)
    state = next
  }
  return { state, moves, misses, trios }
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
            expect(row.rank).toBe(id === winner ? 1 : 2)
            expect(row.total).toBe(trioNumbersOf(state, id).length)
            expect(row.detail.map((line) => line.values?.number)).toEqual(trioNumbersOf(state, id))
            expect(handNumbers(state, id)).toEqual([...handNumbers(state, id)].sort((a, b) => a - b))
          }
        }
        expect(misses).toBeGreaterThan(0)
        expect(trios).toBeGreaterThan(0)
      })
    }
  }

  it("refuses every move once the game is over, whoever sends it", () => {
    const { state } = play(4, false, 9)
    for (const playerId of [...state.seats, "zoe"]) {
      for (const end of ["lowest", "highest"] as End[]) expect(refusal(() => step(state, { type: "reveal", playerId, target: playerId, end }))).toBe("GAME_OVER")
    }
  })
})
