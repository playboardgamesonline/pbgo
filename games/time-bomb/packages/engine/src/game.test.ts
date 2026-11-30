import { createRng, defaultOptions, engineTextKeys, playStepFor, progressOf, stepOf, viewLog } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { OPTIONS } from "./options"
import { setupGame } from "./setup"
import { holder, layout, newState, playRandomly, players, randomAction, seedOf, waiting } from "./test-utils"
import { CLIENT_ACTIONS, TIME_BOMB_ERROR_CODES } from "./types"
import { playerView } from "./view"

// The game as the platform reads it: the `GameDefinition` of @pbgo/engine-kit.

describe("the game definition", () => {
  it("says who it is: TimeBomb, 4 to 8 players, no option (pp. 8-9)", () => {
    expect(GAME.id).toBe("time-bomb")
    expect(GAME.name).toBe("TimeBomb")
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([4, 8])
    expect(Object.keys(GAME.options)).toEqual([])
    expect(defaultOptions(GAME.options)).toEqual({})
    expect(GAME.options).toBe(OPTIONS)
  })

  it("names no text: no option and no line of score, since the game counts no points (p. 12)", () => {
    expect(GAME.scoreLines).toEqual([])
    expect(engineTextKeys(GAME)).toEqual({ required: [], optional: [] })
    const finished = playRandomly(newState(5, seedOf(2)), 2).at(-1)!
    const rows = GAME.view(finished, null).results!.players
    for (const row of rows) {
      expect(row.detail).toEqual([])
      expect(row.total).toBe(0)
    }
  })

  it("accepts the one action of its clients, the cut", () => {
    expect([...GAME.clientActions]).toEqual(["cut"])
    expect(GAME.clientActions).toBe(CLIENT_ACTIONS)
  })

  it("keeps its error codes in one list, without duplicates, the shared ones only", () => {
    expect(TIME_BOMB_ERROR_CODES).toContain("NOT_YOUR_TURN")
    expect(TIME_BOMB_ERROR_CODES).toContain("NOT_WAITING")
    expect(new Set(TIME_BOMB_ERROR_CODES).size).toBe(TIME_BOMB_ERROR_CODES.length)
  })

  it("sets up, applies and views as the engine does", () => {
    const state = GAME.setup({ players: players(6), options: {}, seed: seedOf(1) })
    expect(state).toEqual(setupGame({ players: players(6), seed: seedOf(1) }))
    const action = randomAction(state, createRng(1))
    expect(GAME.apply(state, action)).toEqual(step(state, action).state)
    expect(GAME.view(state, "ana")).toEqual(playerView(state, "ana"))
    expect(GAME.view(state, null).me).toBeNull()
    expect(GAME.isOver(state)).toBe(false)
  })

  it("waits for one player at a time, the holder of the wire cutters, and for nobody once it is over", () => {
    const rng = createRng(seedOf(4))
    let state = newState(7, seedOf(4))
    for (let i = 0; i < 100 && !GAME.isOver(state); i++) {
      expect(GAME.waitingFor!(state), `move ${i}`).toEqual([holder(state)])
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

  it("says how far the game has come: the wires cut over the most four rounds take, 100 once it is over", () => {
    expect(progressOf(GAME, layout({ players: 5 }))).toBe(0)
    // five players: a round is five cuts, a game twenty at most
    const twoRounds = layout({ players: 5, cuts: Array.from({ length: 10 }, (_, i) => ({ from: ["bob", "cleo", "dan", "eva", "ana"][i % 5]!, kind: "safe" as const })) })
    expect(progressOf(GAME, twoRounds)).toBe(50)
    const over = playRandomly(newState(5, seedOf(3)), 3).at(-1)!
    expect(GAME.isOver(over)).toBe(true)
    expect(progressOf(GAME, over)).toBe(100)
  })
})

describe("what the game says happened", () => {
  it("plays through step and autoPlayStep as it does through apply and autoPlayFor, whatever the move", () => {
    const rng = createRng(seedOf(7))
    let state = newState(8, seedOf(7))
    for (let i = 0; i < 100 && !GAME.isOver(state); i++) {
      const action = randomAction(state, rng)
      const stepped = stepOf(GAME, state, action)
      expect(stepped.state, `move ${i}`).toEqual(GAME.apply(state, action))
      const [absent] = GAME.waitingFor!(state)
      expect(playStepFor(GAME, state, absent!).state, `move ${i}`).toEqual(GAME.autoPlayFor!(state, absent!))
      state = stepped.state
    }
  })

  it("says a game from its roles to the winners, in plain data that names only the players of the table", () => {
    const rng = createRng(seedOf(9))
    const seated = players(5).map((player) => player.id)
    let state = newState(5, seedOf(9))
    const events = [...GAME.setupStep!({ players: players(5), options: {}, seed: seedOf(9) }).events]
    for (let i = 0; i < 100 && !GAME.isOver(state); i++) {
      const stepped = GAME.step!(state, randomAction(state, rng))
      events.push(...stepped.events)
      state = stepped.state
    }
    // the whole log, read by a spectator: the roles looked at, the rounds dealt, the cuts, and the end
    const read = viewLog(events, null)
    for (const kind of ["role", "round", "look", "cut", "over"]) expect(read.some((event) => event.kind === kind), kind).toBe(true)
    // the rounds are numbered one after the other from 1
    const rounds = read.flatMap((event) => (event.kind === "round" ? [event.number] : []))
    expect(rounds).toEqual(rounds.map((_, i) => i + 1))
    // every player named is one of the table, and the log holds no name
    const named = new Set<string>()
    for (const event of read) {
      if ("by" in event) named.add(event.by)
      if ("from" in event) named.add(event.from)
      if ("player" in event) named.add(event.player)
      if ("holder" in event) named.add(event.holder)
      if ("winners" in event) event.winners.forEach((id) => named.add(id))
    }
    for (const id of named) expect(seated).toContain(id)
    expect(JSON.stringify(events)).not.toMatch(/[A-Z]{3}/)
    // the last line says who won
    expect(read.at(-1)).toMatchObject({ kind: "over", winners: GAME.view(state, null).results!.winners })
  })
})
