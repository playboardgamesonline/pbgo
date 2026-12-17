import { createRng, defaultOptions, playStepFor, progressOf, stepOf, viewLog } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { OPTIONS } from "./options"
import { setupGame } from "./setup"
import { CLIENT_ACTIONS, ODIN_ERROR_CODES } from "./types"
import { kinds, layout, newState, playCards, playRandomly, players, randomAction, seedOf, waiting } from "./test-utils"
import { playerView } from "./view"

// The game as the platform reads it: the `GameDefinition` of @pbgo/engine-kit.

describe("the game definition", () => {
  it("says who it is: Odin, 2 to 6 players, its two expansions off by default (p. 1, the rules sheets)", () => {
    expect(GAME.id).toBe("odin")
    expect(GAME.name).toBe("Odin")
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([2, 6])
    expect(Object.keys(GAME.options)).toEqual(["odin-thors-hammer", "odin-grumpy-goat"])
    expect(defaultOptions(GAME.options)).toEqual({ "odin-thors-hammer": false, "odin-grumpy-goat": false })
    expect(GAME.options).toBe(OPTIONS)
  })

  it("names no text: the lines of the score are keys the platform words", () => {
    expect(GAME.scoreLines).toEqual(["hands", "ended"])
    const finished = playRandomly(newState(3, seedOf(2)), 2).at(-1)!
    const rows = GAME.view(finished, null).results!.players.flatMap((player) => player.detail)
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) {
      expect(GAME.scoreLines).toContain(row.key)
      expect(row).not.toHaveProperty("label")
    }
  })

  it("says how far the game has come: the highest total over the 15 points that end it, 100 once it is over (p. 1)", () => {
    expect(progressOf(GAME, layout({ players: 3 }))).toBe(0)
    expect(progressOf(GAME, layout({ players: 3, scores: [[0, 3, 6]] }))).toBe(40)
    expect(progressOf(GAME, layout({ players: 3, scores: [[0, 3, 6], [7, 0, 2]] }))).toBe(53)
    const over = layout({ players: 3, hands: { ana: "", bob: "r1", cleo: "b2" }, turn: "bob", starter: "ana", scores: [[0, 9, 9], [9, 0, 7]] })
    expect(GAME.isOver(over)).toBe(true)
    expect(progressOf(GAME, over)).toBe(100)
  })

  it("accepts the actions of its clients", () => {
    expect([...GAME.clientActions]).toEqual(["play", "pass"])
    expect(GAME.clientActions).toBe(CLIENT_ACTIONS)
  })

  it("sets up, applies and views as the engine does", () => {
    const state = GAME.setup({ players: players(4), options: {}, seed: seedOf(1) })
    expect(state).toEqual(setupGame({ players: players(4), seed: seedOf(1) }))
    const action = randomAction(state, createRng(1))
    expect(GAME.apply(state, action)).toEqual(step(state, action).state)
    expect(GAME.view(state, "ana")).toEqual(playerView(state, "ana"))
    expect(GAME.view(state, null).me).toBeNull()
    expect(GAME.isOver(state)).toBe(false)
  })

  it("waits for one player at a time, the player of the turn or the one who deals, and for nobody once it is over", () => {
    const rng = createRng(seedOf(4))
    let state = newState(5, seedOf(4))
    for (let i = 0; i < 20_000 && !GAME.isOver(state); i++) {
      expect(GAME.waitingFor!(state), `move ${i}`).toEqual([state.seats[state.turn]])
      state = step(state, randomAction(state, rng)).state
    }
    expect(GAME.isOver(state)).toBe(true)
    expect(GAME.waitingFor!(state)).toEqual([])
    expect(waiting(state)).toEqual([])
  })

  it("lists the player it waits for from the seats, whatever order a stored state keeps its keys in (jsonb)", () => {
    const state = newState(4, seedOf(8))
    expect(GAME.waitingFor!(reorderKeys(state))).toEqual(GAME.waitingFor!(state))
  })

  it("keeps its error codes in one list, without duplicates", () => {
    expect(ODIN_ERROR_CODES).toContain("NOT_YOUR_TURN")
    expect(ODIN_ERROR_CODES).toContain("NOT_WAITING")
    expect(new Set(ODIN_ERROR_CODES).size).toBe(ODIN_ERROR_CODES.length)
  })
})

describe("what the game says happened", () => {
  it("plays through step and autoPlayStep as it does through apply and autoPlayFor, whatever the move", () => {
    const rng = createRng(seedOf(7))
    let state = newState(4, seedOf(7))
    for (let i = 0; i < 400 && !GAME.isOver(state); i++) {
      const action = randomAction(state, rng)
      const stepped = stepOf(GAME, state, action)
      expect(stepped.state, `move ${i}`).toEqual(GAME.apply(state, action))
      const [absent] = GAME.waitingFor!(state)
      expect(playStepFor(GAME, state, absent!).state, `move ${i}`).toEqual(GAME.autoPlayFor!(state, absent!))
      state = stepped.state
    }
  })

  it("says a game from its first deal to the winners, in plain data that names only the players of the table", () => {
    const rng = createRng(seedOf(9))
    const seated = players(5).map((player) => player.id)
    let state = newState(5, seedOf(9))
    const events = [...GAME.setupStep!({ players: players(5), options: {}, seed: seedOf(9) }).events]
    for (let i = 0; i < 20_000 && !GAME.isOver(state); i++) {
      const stepped = GAME.step!(state, randomAction(state, rng))
      events.push(...stepped.events)
      state = stepped.state
    }
    // nothing is private: the log reads the same for everybody
    expect(events.every((entry) => entry.to === undefined && entry.masked === undefined)).toBe(true)
    const read = viewLog(events, null)
    const said = new Set(read.map((event) => event.kind))
    for (const kind of ["deal", "lead", "play", "pass", "cleared", "end", "over"]) expect(said.has(kind as never), kind).toBe(true)
    // the deals are numbered one after the other from 1
    const deals = read.flatMap((event) => (event.kind === "deal" ? [event.number] : []))
    expect(deals).toEqual(deals.map((_, i) => i + 1))
    // every player named is one of the table, and the log holds no name
    const named = new Set<string>()
    for (const event of read) {
      if ("by" in event) named.add(event.by)
      if ("starter" in event) named.add(event.starter)
      if ("next" in event) named.add(event.next)
      if ("winners" in event) event.winners.forEach((id) => named.add(id))
    }
    for (const id of named) expect(seated).toContain(id)
    expect(JSON.stringify(events)).not.toMatch(/ANA|BOB|CLEO|DAN|EVA/)
    // the last line says who won
    expect(read.at(-1)).toEqual({ kind: "over", winners: GAME.view(state, null).results!.winners })
  })

  it("keeps the kinds of a step in the order they happened: the play, then the end of the deal and of the game", () => {
    const state = layout({ hands: { ana: "r5", bob: "b3", cleo: "g2" }, middle: "k4", turn: "ana", starter: "cleo", scores: [[0, 5, 14]] })
    const last = GAME.step!(state, { type: "play", playerId: "ana", cards: [state.hands[0]![0]!] })
    expect(kinds(last)).toEqual(["play", "end", "over"])
    expect(GAME.isOver(last.state)).toBe(true)
    expect(playCards(layout({ hands: { ana: "r5 r1" }, middle: "k4" }), "ana", "r5").turn).toBe(1)
  })
})
