import { viewLog } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { autoPlayStep } from "./autoplay"
import { debugCommands } from "./debug"
import { GAME } from "./game"
import { setupStep } from "./setup"
import type { PlayerView, State, TrioLogEntry } from "./types"
import { fromHand, fromPlace, layout, newState, players, revealPlace, seedOf, viewOf, waiting } from "./test-utils"

// The ids of the cards a viewer may not see: every hand but their own (every hand for a spectator) and every face-down card of the middle
function hidden(state: State, viewer: string | null): number[] {
  if (GAME.isOver(state)) return []
  const hands = state.seats.flatMap((id, seat) => (id === viewer ? [] : state.hands[seat]!))
  return [...state.middle.filter((id): id is number => id !== null), ...hands]
}

// Whether a JSON holds an id as a number (an opaque id is a number, looked for as one)
const holds = (json: string, id: number) => new RegExp(`(?<![\\d.])${id}(?![\\d.])`).test(json)

const viewers = (state: State) => [...state.seats, null, "stranger"]

describe("who sees what (the spec, Who sees what)", () => {
  it("shows each player their own hand, lowest first, and every other hand as a count, never a number or an id", () => {
    const state = newState(4, seedOf(2))
    for (const viewer of state.seats) {
      const view = viewOf(state, viewer)
      for (const seat of view.players) {
        expect(seat.cards).toBe(state.hands[state.seats.indexOf(seat.id)]!.length)
        if (seat.id === viewer) expect(seat.hand?.map((face) => face.id)).toEqual(state.hands[state.seats.indexOf(viewer)])
        else expect(seat.hand).toBeNull()
      }
      const json = JSON.stringify(view)
      for (const id of hidden(state, viewer)) expect(holds(json, id), `${viewer} sees ${id}`).toBe(false)
    }
  })

  it("shows a spectator and a stranger no hand at all (reading 8)", () => {
    const state = newState(3)
    for (const viewer of [null, "stranger"]) {
      const view = viewOf(state, viewer)
      expect(view.me).toBeNull()
      expect(view.players.every((seat) => seat.hand === null)).toBe(true)
      const json = JSON.stringify(view)
      for (const id of hidden(state, null)) expect(holds(json, id)).toBe(false)
    }
  })

  it("lays the middle face down, place by place, with no number and no id", () => {
    const view = viewOf(newState(5), "ana")
    expect(view.middle).toHaveLength(6)
    expect(view.middle.every((slot) => slot !== null && slot.face === null)).toBe(true)
  })

  it("shows the cards revealed in the turn face up to everybody, with where each came from", () => {
    const state = fromHand(fromPlace(layout({ hands: { ana: [5], bob: [2, 4], cleo: [9] }, middle: [2, 8] }), "ana", 0), "ana", "bob", "lowest")
    for (const viewer of viewers(state)) {
      const view = viewOf(state, viewer)
      expect(view.shown.map(({ card, from }) => ({ number: card.number, from }))).toEqual([
        { number: 2, from: { place: 0 } },
        { number: 2, from: { player: "bob", end: "lowest" } },
      ])
      expect(view.middle[0]).toEqual({ face: view.shown[0]!.card })
      expect(view.missed).toEqual([])
    }
  })

  it("tells the mode, whose turn it is and the trios won to everybody, the same", () => {
    const state = layout({ spicy: true, turn: "bob", won: { cleo: [4] }, hands: { ana: [1] }, middle: [2] })
    for (const viewer of viewers(state)) {
      const view = viewOf(state, viewer)
      expect(view.mode).toBe("spicy")
      expect(view.turn).toBe("bob")
      expect(view.players[2]!.trios.map((trio) => trio.map((face) => face.number))).toEqual([[4, 4, 4]])
      expect(view.standings).toEqual([
        { playerId: "ana", score: 0 },
        { playerId: "bob", score: 0 },
        { playerId: "cleo", score: 1 },
      ])
    }
  })

  it("reads the same once jsonb has reordered the keys of the state", () => {
    const state = fromPlace(newState(6, seedOf(4)), waiting(newState(6, seedOf(4)))[0]!, 0)
    for (const viewer of viewers(state)) expect(viewOf(reorderKeys(state), viewer)).toEqual(viewOf(state, viewer))
  })
})

describe("a turn that failed (reading 6)", () => {
  const failedTurn = () => fromHand(fromPlace(layout({ hands: { ana: [5], bob: [2, 4, 11], cleo: [9] }, middle: [2, 8] }), "ana", 1), "ana", "bob", "highest")

  it("shows the table as the next player finds it, the cards back in their places, and those cards apart under `missed`", () => {
    const state = failedTurn()
    for (const viewer of viewers(state)) {
      const view = viewOf(state, viewer)
      expect(view.turn).toBe("bob")
      expect(view.shown).toEqual([])
      expect(view.missed.map(({ card, from }) => ({ number: card.number, from }))).toEqual([
        { number: 8, from: { place: 1 } },
        { number: 11, from: { player: "bob", end: "highest" } },
      ])
      expect(view.middle).toEqual([{ face: null }, { face: null }])
      expect(view.players[1]!.cards).toBe(3)
    }
    expect(viewOf(state, "bob").players[1]!.hand?.map((face) => face.number)).toEqual([2, 4, 11])
  })

  it("shows nothing of them once the next player has begun: no number and no id, in the view or in the log", () => {
    const before = failedTurn()
    const back = [...before.shown.map((shown) => shown.card)]
    const after = revealPlace(before, "bob", 0)
    for (const viewer of viewers(after.state)) {
      const json = JSON.stringify(viewOf(after.state, viewer))
      for (const id of back) expect(holds(json, id), `${viewer} still sees ${id}`).toBe(viewer === "bob" && after.state.hands[1]!.includes(id))
      expect(JSON.stringify(viewLog(after.events, viewer === "stranger" ? null : viewer))).not.toMatch(/number/)
    }
  })
})

describe("the log", () => {
  it("never says the number of a card that may go back: a reveal says who and from where, a turn that failed says whose", () => {
    let state = newState(4, seedOf(7))
    const events: TrioLogEntry[] = [...setupStep({ players: players(4), seed: seedOf(7) }).events]
    for (let i = 0; i < 60 && !GAME.isOver(state); i++) {
      const result = autoPlayStep(state, waiting(state)[0]!)
      events.push(...result.events)
      state = result.state
    }
    for (const { event } of events) {
      if (event.kind === "reveal") expect(Object.keys(event).sort()).toEqual(["by", "from", "kind"])
      if (event.kind === "miss") expect(Object.keys(event).sort()).toEqual(["by", "kind"])
    }
    expect(events.some(({ event }) => event.kind === "miss")).toBe(true)
  })

  it("is public: no line is addressed to some players only", () => {
    const state = newState(3, seedOf(8))
    const result = autoPlayStep(state, waiting(state)[0]!)
    expect(result.events.every((entry) => entry.to === undefined && entry.masked === undefined)).toBe(true)
  })
})

describe("the end of the game (reading 9)", () => {
  it("lays every card left face up for everybody, the hands and the middle", () => {
    const over = debugCommands.over!(newState(5, seedOf(3)))
    expect(GAME.isOver(over)).toBe(true)
    for (const viewer of viewers(over)) {
      const view: PlayerView = viewOf(over, viewer)
      expect(view.turn).toBeNull()
      view.players.forEach((seat, i) => expect(seat.hand?.map((face) => face.id)).toEqual(over.hands[i]))
      view.middle.forEach((slot, place) => {
        const id = over.middle[place]
        expect(slot).toEqual(id === null || id === undefined ? null : { face: { id, number: expect.any(Number) } })
      })
      expect(view.results).not.toBeNull()
    }
  })
})
