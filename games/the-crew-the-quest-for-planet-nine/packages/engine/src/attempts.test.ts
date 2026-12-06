import { ROUND_BREAK_SECONDS } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { verdictOf } from "./judge"
import { results, scoreOf } from "./results"
import { act, card, idAt, newState, playTrick, playUntil, refusal, rigged, said, seedOf, viewOf, waiting } from "./test-utils"
import { COUNT_SECONDS, type State } from "./types"

/** Four players with the commander in seat 0; seat 1 owns the pink 9, which it wins in the first trick, or loses to seat 2's rocket. */
const table = (): State =>
  rigged(4, {
    hands: [
      ["pink-5", "rocket-4", "blue-2"],
      ["pink-9", "blue-9", "rocket-1"],
      ["green-3", "yellow-7", "rocket-2"],
      ["pink-1", "yellow-9", "green-9"],
    ],
    tasks: [{ card: "pink-9", owner: 1 }],
  })

const LOSING_TRICK = ["pink-5", "pink-9", "rocket-2", "pink-1"] as const
const WINNING_TRICK = ["pink-5", "pink-9", "yellow-7", "pink-1"] as const

/** The last card of the losing trick, played at the time `at`. */
function loseAt(at?: number): State {
  const s = playTrick(table(), [...LOSING_TRICK.slice(0, 3)])
  return act(s, { type: "play", playerId: idAt(s, 3), card: card(s, "pink-1"), ...(at === undefined ? {} : { at }) } as never)
}

describe("an attempt lost (p. 10)", () => {
  it("rests on the table for the break when the server played the losing card at a time: nobody is waited for, the clock deals the next attempt", () => {
    const s = loseAt(1_000)
    expect(verdictOf(s)).toEqual({ kind: "lost", reason: "task", trick: 1 })
    expect(waiting(s)).toEqual([])
    expect(GAME.nextDeadline!(s)).toEqual({ at: 1_000 + (COUNT_SECONDS + ROUND_BREAK_SECONDS) * 1_000, action: { type: "nextRound", playerId: "system", at: 1_000 + (COUNT_SECONDS + ROUND_BREAK_SECONDS) * 1_000 } })
    expect(viewOf(s, null).phase).toEqual({ kind: "lost", reason: "task", trick: 1, clock: true, dealer: idAt(s, 0) })
    expect(refusal(() => act(s, { type: "deal", playerId: idAt(s, 0) }))).toBe("NOT_YOUR_TURN")
    const { state, events } = said(s, GAME.nextDeadline!(s)!.action)
    expect(state.attempt).toBe(2)
    expect(state.break).toBeUndefined()
    expect(events[0]!.event).toMatchObject({ kind: "attempt", number: 2 })
  })

  it("waits for its commander's deal when the losing card came with no time (reading 1 of the plan)", () => {
    const s = loseAt()
    expect(s.break).toBeUndefined()
    expect(GAME.nextDeadline!(s)).toBeNull()
    expect(waiting(s)).toEqual([idAt(s, 0)])
    expect(viewOf(s, null).phase).toMatchObject({ kind: "lost", clock: false, dealer: idAt(s, 0) })
    expect(refusal(() => act(s, { type: "deal", playerId: idAt(s, 1) }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 1), card: card(s, "blue-9") }))).toBe("INVALID_PHASE")
    expect(act(s, { type: "deal", playerId: idAt(s, 0) }).attempt).toBe(2)
  })

  it("says why in the log, after the trick that lost it", () => {
    const s = playTrick(table(), [...LOSING_TRICK.slice(0, 3)])
    const { events } = said(s, { type: "play", playerId: idAt(s, 3), card: card(s, "pink-1") })
    expect(events.map(({ event }) => event.kind)).toEqual(["play", "trick", "lost"])
    expect(events.at(-1)!.event).toEqual({ kind: "lost", reason: "task", trick: 1 })
  })

  it("is followed by a new deal: every card under a new id, a new commander, new task cards, nothing taken, nothing played", () => {
    // A real deal of mission 10 whose four tasks all went to seat 0, played by plain moves until the attempt ends (lost, at this seed)
    const s = newState(4, seedOf(6), 10)
    const u = playUntil({ ...s, phase: "tricks", tasks: s.tasks.map((task) => ({ ...task, owner: 0 })) }, (state) => verdictOf(state) !== null)
    expect(verdictOf(u)?.kind).toBe("lost")
    const next = act(u, { type: "deal", playerId: idAt(u, u.commander) })
    expect(next.attempt).toBe(2)
    expect(next.ids).not.toEqual(u.ids)
    expect(next.tricks).toEqual([])
    expect(next.trick).toEqual([])
    expect(next.tasks).toHaveLength(4)
    expect(next.tasks.every((task) => task.owner === null)).toBe(true)
    expect(next.phase).toBe("take")
    expect(next.hands[next.commander]).toContain(card(next, "rocket-4"))
    expect(viewOf(next, null).standings.map((standing) => standing.score)).toEqual([2, 2, 2, 2])
  })

  it("refuses the clock's deal while the attempt goes on, and a player who sends it as theirs", () => {
    const s = table()
    expect(refusal(() => act(s, { type: "nextRound", playerId: "system", at: 0 }))).toBe("INVALID_PHASE")
    expect(refusal(() => act(s, { type: "nextRound", playerId: idAt(s, 0) } as never))).toBe("INVALID_ACTION")
  })
})

describe("the mission completed (p. 10)", () => {
  const won = (): State => playTrick(table(), [...WINNING_TRICK])

  it("ends the game, won by the whole crew: nobody is waited for, every action is refused (GAME_OVER)", () => {
    const s = won()
    expect(GAME.isOver(s)).toBe(true)
    expect(waiting(s)).toEqual([])
    expect(GAME.nextDeadline!(s)).toBeNull()
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 1), card: card(s, "blue-9") }))).toBe("GAME_OVER")
    expect(refusal(() => act(s, { type: "nextRound", playerId: "system", at: 0 }))).toBe("GAME_OVER")
    expect(GAME.progress!(s)).toBe(100)
  })

  it("says so in the log, with the attempts it took", () => {
    const s = playTrick(table(), [...WINNING_TRICK.slice(0, 3)])
    const { events } = said(s, { type: "play", playerId: idAt(s, 3), card: card(s, "pink-1") })
    expect(events.map(({ event }) => event.kind)).toEqual(["play", "trick", "fulfilled", "won"])
    expect(events.at(-1)!.event).toEqual({ kind: "won", attempts: 1, distress: false })
  })

  it("gives every player rank 1 with the crew's score, the attempts, one more with the distress signal (pp. 10, 13)", () => {
    const s = won()
    expect(results(s)).toEqual({
      players: s.seats.map((playerId) => ({
        playerId,
        total: 1,
        rank: 1,
        detail: [
          { key: "attempts", points: 1 },
          { key: "distress", points: 0 },
        ],
      })),
      winners: s.seats,
      coop: "won",
    })
    const third = { ...s, attempt: 3, distress: true }
    expect(scoreOf(third)).toBe(4)
    expect(results(third)!.players[0]).toMatchObject({ total: 4, detail: [{ key: "attempts", points: 3 }, { key: "distress", points: 1 }] })
  })

  it("has no results while the attempt goes on, nor after an attempt lost", () => {
    expect(results(table())).toBeNull()
    expect(results(loseAt())).toBeNull()
  })
})
