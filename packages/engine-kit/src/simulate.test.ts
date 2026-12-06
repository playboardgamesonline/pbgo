import { describe, expect, it } from "vitest"
import type { PlayerAction } from "./contract"
import { systemAction } from "./deadline"
import { EngineError } from "./errors"
import { simulate, type SimulatedMove } from "./simulate"

/** A game of counting: the players add 1 or 2 in turn until the count reaches the target, with a rest of one second after every fifth move when the game has a clock */
type State = { count: number; turn: number; players: string[]; target: number; rest?: number; order?: Record<string, number> }
type Action = PlayerAction & { type: "add" | "wake"; by?: number }

const step = (state: State, action: Action) => {
  if (action.type === "wake") {
    if (state.rest === undefined) throw new EngineError("NOT_WAITING")
    const { rest: _rest, ...awake } = state
    return { state: awake, events: [{ event: "wake" }] }
  }
  if (state.rest !== undefined || state.players[state.turn] !== action.playerId) throw new EngineError("NOT_YOUR_TURN")
  const count = state.count + (action.by ?? 1)
  const next: State = { ...state, count, turn: (state.turn + 1) % state.players.length }
  if (action.at !== undefined && count % 5 === 0 && count < state.target) next.rest = action.at + 1000
  return { state: next, events: [{ event: `add ${action.by ?? 1}` }] }
}

const GAME = {
  apply: (state: State, action: Action) => step(state, action).state,
  step,
  isOver: (state: State) => state.count >= state.target,
  waitingFor: (state: State) => (state.rest === undefined ? [state.players[state.turn]!] : []),
  autoPlayFor: (state: State, playerId: string, at?: number) => step(state, { type: "add", playerId, at }).state,
  autoPlayStep: (state: State, playerId: string, at?: number) => step(state, { type: "add", playerId, at }),
  nextDeadline: (state: State) => (state.rest === undefined ? null : { at: state.rest, action: systemAction("wake", state.rest) as Action }),
}

const fresh = (target = 40): State => ({ count: 0, turn: 0, players: ["ana", "bob", "cleo"], target })
const randomAction = (_state: State, rng: () => number, playerId: string): Action => ({ type: "add", playerId, by: rng() < 0.5 ? 1 : 2 })

describe("simulate", () => {
  it("plays a game to its end, each move by the player the game waits for, and tells every move", () => {
    const seen: SimulatedMove<State, Action, string>[] = []
    const run = simulate<State, Action, string>(GAME, { state: fresh(), seed: 3, randomAction, onMove: (move) => seen.push(move) })
    expect(run.problems).toEqual([])
    expect(run.over).toBe(true)
    expect(run.moves).toBe(seen.length)
    expect(seen.every((move) => move.how === "action" && move.by === move.before.players[move.before.turn])).toBe(true)
    expect(seen.at(-1)!.after).toBe(run.state)
    expect(seen[4]!.at).toBe("seed 3, move 4")
  })

  it("plays the same game again from the same seed", () => {
    const a = simulate<State, Action, string>(GAME, { state: fresh(), seed: 9, randomAction })
    const b = simulate<State, Action, string>(GAME, { state: fresh(), seed: 9, randomAction })
    expect(b.state).toEqual(a.state)
    expect(b.moves).toBe(a.moves)
  })

  it("plays a share of the moves for a player who is away", () => {
    const run = simulate<State, Action, string>(GAME, { state: fresh(200), seed: 5, randomAction, away: 1 / 3 })
    expect(run.problems).toEqual([])
    expect(run.playedFor).toBeGreaterThan(run.moves / 6)
    expect(run.playedFor).toBeLessThan(run.moves / 2)
  })

  it("stamps the moves with a time and plays the deadlines of the clock when the run has one", () => {
    const seen: SimulatedMove<State, Action, string>[] = []
    const run = simulate<State, Action, string>(GAME, { state: fresh(), seed: 3, randomAction, clock: { start: 1_000_000, perMove: 400 }, onMove: (move) => seen.push(move) })
    expect(run.problems).toEqual([])
    expect(run.deadlines).toBeGreaterThan(0)
    const deadline = seen.find((move) => move.how === "deadline")!
    expect(deadline.by).toBe("system")
    expect(deadline.action!.at).toBe(deadline.before.rest)
    // time never goes back: the move after a deadline is played no earlier than the deadline
    const times = seen.map((move) => move.action!.at!)
    expect(times.every((time, i) => i === 0 || time >= times[i - 1]!)).toBe(true)
  })

  it("says so when a game waits for nobody and no clock can play", () => {
    const stuck = { ...GAME, waitingFor: () => [] }
    const run = simulate<State, Action, string>(stuck, { state: fresh(), seed: 1, randomAction })
    expect(run.over).toBe(false)
    expect(run.problems[0]).toContain("waits for nobody and has no deadline")
  })

  it("says so when a game does not end", () => {
    const run = simulate<State, Action, string>(GAME, { state: fresh(1000), seed: 1, randomAction, maxMoves: 10, label: "3 players, seed 1" })
    expect(run.problems).toEqual(["3 players, seed 1: the game did not end in 10 moves"])
  })

  it("says so when a move the run plays is refused, and stops there", () => {
    const wrong = (state: State, _rng: () => number): Action => ({ type: "add", playerId: state.players[(state.turn + 1) % state.players.length]! })
    const run = simulate<State, Action, string>(GAME, { state: fresh(), seed: 1, randomAction: wrong })
    expect(run.problems).toEqual(["seed 1, move 0: a legal move was refused with NOT_YOUR_TURN"])
    expect(run.moves).toBe(0)
  })

  it("throws on a move that writes into the state it is given", () => {
    const writing = { ...GAME, step: (state: State, action: Action) => ((state.count += 1), step(state, action)) }
    expect(() => simulate<State, Action, string>(writing, { state: fresh(), seed: 1, randomAction })).toThrow(TypeError)
  })

  it("finds a move that takes an order from the keys of an object", () => {
    const keyed = {
      ...GAME,
      step: (state: State, action: Action) => {
        const first = Object.keys(state.order!)[0] === "a" ? 1 : 2
        return step(state, { ...action, by: first })
      },
    }
    const run = simulate<State, Action, string>(keyed, { state: { ...fresh(), order: { b: 2, a: 1 } }, seed: 1, randomAction })
    expect(run.problems.some((problem) => problem.includes("a stored copy of the state plays another move"))).toBe(true)
  })

  it("finds a play for an absent player that autoPlayStep and playFor do not agree on", () => {
    const split = { ...GAME, autoPlayFor: (state: State, playerId: string) => step(state, { type: "add", playerId, by: 2 }).state }
    const run = simulate<State, Action, string>(split, { state: fresh(), seed: 1, randomAction, away: 1 })
    expect(run.problems.some((problem) => problem.includes("autoPlayStep and playFor disagree"))).toBe(true)
  })
})
