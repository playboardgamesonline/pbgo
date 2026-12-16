import { type Rng, createRng, viewLog } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import type { HanabiLogEntry, PlayerView, State } from "./types"
import { discardCard, giveClue, layout, newState, playCard, players, randomAction, seedOf, viewOf } from "./test-utils"

/** Every `{ id, … }` object of a JSON value: the cards a view or a log shows, with what it says of each. */
function cardsIn(value: unknown, found: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(value)) for (const item of value) cardsIn(item, found)
  else if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>
    if (typeof record.id === "number" || typeof record.card === "number") found.push(record)
    for (const item of Object.values(record)) cardsIn(item, found)
  }
  return found
}

/**
 * What a viewer is told of the faces of the cards a seat holds, from a view or from the lines of a log they read: the faces next to an id of that hand, which
 * must be none for its holder and a spectator.
 */
function facesShownOf(state: State, seat: number, value: unknown): unknown[] {
  const held = new Set(state.hands[seat]!.map((card) => card.id))
  return cardsIn(value).flatMap((record) => {
    const id = typeof record.id === "number" ? record.id : record.card
    if (!held.has(id as number)) return []
    const face = record.face ?? record.type
    return face === undefined || face === null ? [] : [face]
  })
}

describe("who sees what (2019 rulebook, pp. 2–5)", () => {
  it("shows a player the faces of every other hand and none of their own, in the order of the row", () => {
    const s = layout({ players: 3, hands: { ana: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"], bob: ["red-1", "red-1", "red-3", "red-4", "red-5"] } })
    const view = viewOf(s, "ana")
    expect(view.me).toBe("ana")
    expect(view.hands.map((hand) => hand.playerId)).toEqual(["ana", "bob", "cleo"])
    expect(view.hands[0]!.cards.map((card) => card.face)).toEqual([null, null, null, null, null])
    expect(view.hands[0]!.cards.map((card) => card.id)).toEqual(s.hands[0]!.map((card) => card.id))
    expect(view.hands[1]!.cards.map((card) => card.face)).toEqual(["red-1", "red-1", "red-3", "red-4", "red-5"])
    expect(view.hands[2]!.cards.every((card) => card.face !== null)).toBe(true)
  })

  it("shows a spectator and a stranger no face of any hand (the reading validated with the plan), and gives them no `me`", () => {
    const s = newState(4)
    for (const viewer of [null, "stranger"]) {
      const view = viewOf(s, viewer)
      expect(view.me).toBeNull()
      expect(view.hands.flatMap((hand) => hand.cards.map((card) => card.face))).toEqual(Array(16).fill(null))
    }
  })

  it("lays every hand face up for everybody once the game is over", () => {
    const s = layout({ players: 2, turn: "ana", mistakes: 2, hands: { ana: ["red-3", "white-1", "white-1", "white-1", "blue-1"], bob: ["white-2", "red-1", "red-2", "yellow-1", "green-1"] } })
    const over = playCard(s, "ana", "red-3")
    for (const viewer of ["ana", "bob", null]) {
      const view = viewOf(over, viewer)
      expect(view.hands[0]!.cards.map((card) => card.face)).toEqual(["white-1", "white-1", "white-1", "blue-1"])
      expect(view.hands[1]!.cards.map((card) => card.face)).toEqual(["white-2", "red-1", "red-2", "yellow-1", "green-1"])
    }
  })

  it("never shows a card of the draw pile, only its count, even once the game is over", () => {
    const s = layout({ players: 2, turn: "ana", mistakes: 2, hands: { ana: ["red-3", "white-1", "white-1", "white-1", "blue-1"] } })
    for (const state of [s, playCard(s, "ana", "red-3")]) {
      for (const viewer of ["ana", "bob", null]) {
        const view = viewOf(state, viewer)
        expect(view.deck).toBe(state.deck.length)
        const json = JSON.stringify(view)
        for (const id of state.deck) expect(json).not.toContain(String(id))
      }
    }
  })

  it("shows everybody the fireworks, the discard pile in its order, the tokens, the count of the draw pile and whose turn it is", () => {
    const s = layout({ players: 3, turn: "bob", clues: 5, mistakes: 1, fireworks: { red: 2 }, discard: ["white-5", "blue-1"], hands: { bob: ["red-3", "white-1", "white-1", "white-1", "blue-2"] } })
    const after = discardCard(s, "bob", "blue-2")
    const views = ["ana", "bob", "cleo", null].map((viewer) => viewOf(after, viewer))
    for (const view of views) {
      expect(view.fireworks.map((firework) => [firework.color, firework.cards.map((card) => card.type)])).toEqual([
        ["white", []],
        ["red", ["red-1", "red-2"]],
        ["blue", []],
        ["yellow", []],
        ["green", []],
      ])
      expect(view.discard.map((card) => card.type)).toEqual(["white-5", "blue-1", "blue-2"])
      expect([view.clues, view.mistakes, view.deck, view.turn, view.turnsLeft]).toEqual([6, 1, after.deck.length, "cleo", null])
      expect(view.can).toEqual({ clue: true, discard: true })
    }
  })

  it("gives the table's score beside every player, the same for every viewer, and 0 once the game is lost", () => {
    const s = layout({ players: 3, turn: "ana", mistakes: 2, fireworks: { white: 3, green: 1 }, hands: { ana: ["blue-3", "white-1", "white-1", "red-1", "red-1"] } })
    for (const viewer of ["ana", "bob", null]) {
      expect(viewOf(s, viewer).score).toBe(4)
      expect(viewOf(s, viewer).standings).toEqual([
        { playerId: "ana", score: 4 },
        { playerId: "bob", score: 4 },
        { playerId: "cleo", score: 4 },
      ])
    }
    const lost = playCard(s, "ana", "blue-3")
    expect(viewOf(lost, "bob").standings.map((row) => row.score)).toEqual([0, 0, 0])
    expect(viewOf(lost, "bob").turn).toBeNull()
    expect(viewOf(lost, "bob").can).toEqual({ clue: false, discard: false })
  })

  it("shows every player the notes of every card, their own included, and the shifts (the reading validated for p. 3)", () => {
    let s = layout({ players: 3, turn: "ana", hands: { bob: ["white-1", "red-1", "red-3", "blue-4", "white-5"] } })
    s = giveClue(s, "ana", "bob", { color: "red" })
    for (const viewer of ["ana", "bob", "cleo", null]) {
      expect(viewOf(s, viewer).hands[1]!.cards.map((card) => card.notes)).toEqual([
        { color: null, value: null, notColors: ["red"], notValues: [] },
        { color: "red", value: null, notColors: [], notValues: [] },
        { color: "red", value: null, notColors: [], notValues: [] },
        { color: null, value: null, notColors: ["red"], notValues: [] },
        { color: null, value: null, notColors: ["red"], notValues: [] },
      ])
    }
  })

  it("gives no notes when the table plays with them off, the option `clue-notes`, and the state keeps them: the log alone shows the information", () => {
    const off = GAME.setup({ players: players(3), options: { "clue-notes": false }, seed: seedOf(2) })
    expect(off.options).toMatchObject({ "clue-notes": false })
    const told = giveClue({ ...layout({ players: 3, turn: "ana", hands: { bob: ["white-1", "red-1", "red-3", "blue-4", "white-5"] } }), options: off.options }, "ana", "bob", { color: "red" })
    for (const viewer of ["ana", "bob", "cleo", null]) expect(viewOf(told, viewer).hands.flatMap((hand) => hand.cards.map((card) => card.notes))).toEqual(Array(15).fill(null))
    expect(told.hands[1]!.map((card) => card.color)).toEqual([null, "red", "red", null, null])
    expect(GAME.setup({ players: players(3), options: {}, seed: seedOf(2) }).options).toMatchObject({ "clue-notes": true })
  })

  it("carries the results once the game is over, the same for every viewer, and none before", () => {
    const s = layout({ players: 2, turn: "ana", mistakes: 2, hands: { ana: ["red-3", "white-1", "white-1", "white-1", "blue-1"] } })
    expect(viewOf(s, "ana").results).toBeNull()
    const over = playCard(s, "ana", "red-3")
    expect(viewOf(over, "ana").results).toEqual(viewOf(over, null).results)
    expect(viewOf(over, "bob").results?.coop).toBe("lost")
  })
})

describe("no viewer is ever told a face of their own hand", () => {
  // Whole games at every table size: after every move, in each view and in the lines of the log each player reads, no face is told next to an id that its
  // reader holds, and a spectator is told no face of any hand. The contract suite cannot check it: an opaque id that its holder sees is no secret, the face it
  // hides is (see Friction in the plan)
  it("in the view, nor in the log, for every seat and a spectator, while the game goes on", () => {
    for (let n = 2; n <= 5; n++) {
      for (let game = 0; game < 4; game++) {
        const rng: Rng = createRng(seedOf(game))
        let s = GAME.setup({ players: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` })), options: {}, seed: seedOf(game + 10) })
        let log: HanabiLogEntry[] = []
        for (let move = 0; move < 200 && !GAME.isOver(s); move++) {
          const played = step(s, randomAction(s, rng))
          s = played.state
          log = [...log, ...played.events]
          if (GAME.isOver(s)) break
          s.seats.forEach((viewer, seat) => {
            const view: PlayerView = viewOf(s, viewer)
            expect(facesShownOf(s, seat, view)).toEqual([])
            expect(facesShownOf(s, seat, viewLog(log, viewer))).toEqual([])
          })
          const spectator = viewOf(s, null)
          s.seats.forEach((_, seat) => {
            expect(facesShownOf(s, seat, spectator)).toEqual([])
            expect(facesShownOf(s, seat, viewLog(log, null))).toEqual([])
          })
        }
      }
    }
  })
})
