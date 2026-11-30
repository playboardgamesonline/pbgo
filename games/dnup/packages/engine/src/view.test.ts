import { isDeepStrictEqual } from "node:util"
import { cardOf } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { CARDS, CATALOGUE } from "./catalogue"
import { idsIn, layout, newState, playRandomly, seedOf, viewOf } from "./test-utils"
import type { State } from "./types"

/** An id written in a view, as a number: not a digit of another one. */
const shows = (json: string, id: number) => new RegExp(`(^|[^0-9])${id}([^0-9]|$)`).test(json)

/** States met in whole games played at random, at every table size. */
function states(): State[] {
  return [2, 3, 4, 5].flatMap((n) => playRandomly(newState(n, seedOf(n)), seedOf(10 + n)).filter((_, i) => i % 5 === 0))
}

describe("a hand (p. 1: without showing the other players)", () => {
  it("is shown to its owner as faces: the id, the key, the way up and the value it gives", () => {
    const state = layout({ players: 3, hands: { ana: ["5/2", "9/3"], bob: ["2/4"], cleo: ["2/4"] }, turn: { player: "ana" } })
    const [five, nine] = idsIn(state, "ana", ["5/2", "9/3"])
    expect(viewOf(state, "ana").me?.hand).toEqual([
      { id: five, type: "2-5", turned: true, value: 5 },
      { id: nine, type: "3-9", turned: true, value: 9 },
    ])
  })

  it("is a number of cards to everybody else, never a value, a way up or an id", () => {
    for (const state of states()) {
      for (const viewer of [...state.seats, null, "stranger"]) {
        const view = viewOf(state, viewer)
        const json = JSON.stringify(view)
        state.seats.forEach((id, seat) => {
          if (id === viewer) return
          for (const card of state.hands[seat]!) expect(shows(json, card), `${String(viewer)} sees a card of ${id}`).toBe(false)
        })
        expect(view.players.map((player) => player.hand)).toEqual(state.hands.map((hand) => hand.length))
      }
    }
  })

  it("leaves a spectator and a stranger with no `me`", () => {
    const state = newState(3)
    expect(viewOf(state, null).me).toBeNull()
    expect(viewOf(state, "stranger").me).toBeNull()
  })
})

describe("the table", () => {
  it("shows every set to everybody, each card with its way up and its value, in each area", () => {
    const state = layout({ players: 2, hands: { ana: ["9/1"], bob: ["2/4"] }, sets: { bob: ["6/2", "6/4"] }, sets2: { ana: ["7/1"] }, turn: { player: "ana" } })
    const view = viewOf(state, null)
    expect(view.players[1]!.sets[0]!.map(({ type, turned, value }) => ({ type, turned, value }))).toEqual([
      { type: "2-6", turned: true, value: 6 },
      { type: "4-6", turned: true, value: 6 },
    ])
    expect(view.players[1]!.sets[1]).toEqual([])
    expect(view.players[0]!.sets[1]!.map((face) => face.value)).toEqual([7])
  })

  it("shows the discard pile as its size alone: it lies face down (p. 1)", () => {
    const state = layout({ players: 3, hands: { ana: ["9/1"], bob: ["2/4"], cleo: ["2/4"] }, discard: ["5/7"] })
    const view = viewOf(state, "ana")
    expect(view.discard).toBe(state.discard.length)
    for (const id of state.discard) expect(shows(JSON.stringify(view), id)).toBe(false)
  })

  it("is the same for every viewer but for `me`", () => {
    for (const state of states()) {
      const reference = viewOf(state, null)
      for (const viewer of [...state.seats, "stranger"]) expect(isDeepStrictEqual({ ...viewOf(state, viewer), me: null }, reference), String(viewer)).toBe(true)
    }
  })

  it("is the same once the database has reordered the keys of the state", () => {
    for (const state of states().slice(0, 40)) for (const viewer of [...state.seats, null]) expect(viewOf(reorderKeys(state), viewer)).toEqual(viewOf(state, viewer))
  })
})

describe("what the player of the turn may do", () => {
  it("is offered to them alone, on their turn", () => {
    const state = layout({ players: 3, hands: { ana: ["9/1"], bob: ["2/4"], cleo: ["2/4"] }, turn: { player: "ana" } })
    expect(viewOf(state, "ana").me?.moves).toEqual({ play: [{ value: 9, sizes: [1] }], add: [], take: [] })
    expect(viewOf(state, "bob").me?.moves).toBeNull()
  })

  it("never offers a set that a set of the same size, as high or higher, blocks", () => {
    for (const state of states()) {
      const { phase } = viewOf(state, null)
      if (phase.kind !== "turn") continue
      const { me } = viewOf(state, phase.player)
      const sizes = new Map(state.areas.flat().filter((set) => set.length > 0).map((set) => [set.length, valueOf(state, set[0]!)]))
      for (const { value, sizes: offered } of me!.moves!.play) {
        for (const size of offered) expect((sizes.get(size) ?? 0) < value, `${size} of ${value}`).toBe(true)
        expect(Math.max(...offered)).toBeLessThanOrEqual(me!.hand.filter((face) => face.value === value).length)
      }
    }
  })
})

describe("the score", () => {
  it("is in the view as standings, one for each seat in seat order, and what wins as its target", () => {
    const state = layout({ players: 4, hands: { ana: ["9/1"], bob: ["2/4"], cleo: ["2/4"], dan: ["1/6"] }, won: { bob: 2, dan: 3 } })
    const view = viewOf(state, "cleo")
    expect(view.standings).toEqual([
      { playerId: "ana", score: 0 },
      { playerId: "bob", score: 2 },
      { playerId: "cleo", score: 0 },
      { playerId: "dan", score: 3 },
    ])
    expect(view.players.map((player) => player.won)).toEqual([0, 2, 0, 3])
    expect(view.target).toBe(4)
    expect(view.results).toBeNull()
  })
})

/** The value of a card as the rulebook reads it, written again from the face and the way up. */
function valueOf(state: State, id: number): number {
  const { top, bottom } = CARDS[CATALOGUE[cardOf(state.ids, id)]!]
  return state.turned[cardOf(state.ids, id)] ? bottom : top
}
