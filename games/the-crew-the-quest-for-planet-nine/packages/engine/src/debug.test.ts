import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { debugCommands } from "./debug"
import { GAME } from "./game"
import { verdictOf } from "./judge"
import { tricksPerAttempt } from "./machine"
import { results } from "./results"
import { act, handOf, idAt, names, newState, phaseOf, plainMove, problems, seedOf, viewOf, waiting } from "./test-utils"
import type { Action, State } from "./types"

// The debug panel and the scenarios of the board's sandbox: development only. Each command is a function of a state that plays by the rules, leaves a state the rules could have reached and never writes
// into the state it is given (frozen here).

const run = (command: string, state: State): State => debugCommands[command]!(deepFreeze(structuredClone(state)))

/** The state holds together, every card in one place. */
const sound = (state: State) => expect(problems(state)).toEqual([])

const SIZES = [2, 3, 4, 5] as const

/** An attempt lost by a move that carries its time, so that the clock of the break runs: mission 10's four tasks are lost by the plain moves at four players. */
function resting(): State {
  let s = newState(4, seedOf(3), 10)
  while (verdictOf(s) === null) s = act(s, { ...plainMove(s), at: 60_000 } as Action)
  return s
}

describe("the commands of the board", () => {
  it("are the shared `turn` and `over`, and the situations of an attempt", () => {
    expect(Object.keys(GAME.debug!)).toEqual(["turn", "over", "opening", "trick", "lost", "communicate", "distress"])
  })

  it("leave a completed mission as it is", () => {
    const over = run("over", newState(3, seedOf(1)))
    expect(GAME.isOver(over)).toBe(true)
    for (const command of Object.keys(debugCommands)) expect(run(command, over), command).toEqual(over)
  })
})

describe("`turn` and `over`, the shared commands", () => {
  it("`turn` plays for the first player the game waits for, as for an absent player", () => {
    const s = newState(4, seedOf(2), 20)
    expect(run("turn", s)).toEqual(GAME.autoPlayFor!(s, waiting(s)[0]!))
  })

  it("`turn` lets the clock deal the next attempt during the break, when nobody is waited for", () => {
    const s = resting()
    expect(s.break).toBeDefined()
    expect(waiting(s)).toEqual([])
    const next = run("turn", s)
    expect(next.attempt).toBe(s.attempt + 1)
    expect(next.break).toBeUndefined()
    sound(next)
  })

  it.each(SIZES)("`over` plays mission 1 to its end at %i players: the mission is completed, with its score", (n) => {
    const after = run("over", newState(n, seedOf(n)))
    expect(GAME.isOver(after)).toBe(true)
    expect(results(after)).toMatchObject({ coop: "won", winners: after.seats })
    expect(results(after)!.players[0]!.total).toBe(after.attempt + (after.distress ? 1 : 0))
    sound(after)
  })

  it("`over` changes nothing in a mission the plain moves do not complete in a hundred attempts", () => {
    const s = newState(4, seedOf(1), 47)
    expect(run("over", s)).toEqual(s)
  })
})

describe("the situations of an attempt", () => {
  it.each(SIZES)("`opening` plays the opening of every kind of mission to its first trick at %i players", (n) => {
    // taken in turn, the commander's decision and distribution, the tokens, the questions, the naming, the handover at five, the pink nine, the roles, the draws
    for (const mission of [1, 5, 11, 12, 20, 23, 24, 25, 33, 40, 41, 46, 50]) {
      const after = run("opening", newState(n, seedOf(n + mission), mission))
      expect(after.phase, `mission ${mission}`).toBe("tricks")
      expect(after.trick.length + after.tricks.length, `mission ${mission}`).toBe(0)
      expect(["window", "play"]).toContain(phaseOf(after))
      expect(after.tasks.every((task) => task.owner !== null)).toBe(true)
      sound(after)
      expect(run("opening", after), "unchanged at the tricks").toEqual(after)
    }
  })

  it("`opening` on a lost attempt plays the opening of the next one", () => {
    const lost = run("lost", newState(4, seedOf(4), 20))
    const after = run("opening", lost)
    expect(after.attempt).toBe(lost.attempt + 1)
    expect(after.phase).toBe("tricks")
    expect(after.tricks).toEqual([])
    sound(after)
  })

  it.each(SIZES)("`trick` plays the trick going on to its end, the opening first, at %i players", (n) => {
    let s = newState(n, seedOf(n), 4)
    for (let k = 1; k <= tricksPerAttempt(s) && verdictOf(s) === null; k++) {
      s = run("trick", s)
      expect(s.tricks).toHaveLength(k)
      expect(s.trick).toEqual([])
      sound(s)
    }
    expect(verdictOf(s)).not.toBeNull()
  })

  it.each(SIZES)("`lost` plays the attempt until it is lost at %i players, for the missions of tasks, goals and limits", (n) => {
    for (const mission of [1, 9, 16, 26, 33, 44, 47, 50]) {
      const after = run("lost", newState(n, seedOf(n * mission), mission))
      expect(verdictOf(after)?.kind, `mission ${mission}`).toBe("lost")
      expect(viewOf(after, null).phase).toMatchObject({ kind: "lost", clock: false, dealer: idAt(after, after.commander) })
      expect(waiting(after)).toEqual([idAt(after, after.commander)])
      sound(after)
      expect(run("lost", after), "unchanged once lost").toEqual(after)
      expect(run("turn", after).attempt, "the commander deals the next one").toBe(after.attempt + 1)
    }
  })

  it.each(SIZES)("`communicate` has the first player who may communicate do so, one after the other, at %i players", (n) => {
    let s = newState(n, seedOf(n), 1)
    for (let used = 1; used <= n; used++) {
      s = run("communicate", s)
      // all in the window before the first trick, in seat order: every hand holds the highest card of one of its colors at least
      expect(s.tricks, `communication ${used}`).toEqual([])
      expect(s.radio.map((radio) => radio !== null)).toEqual(s.seats.map((_, seat) => seat < used))
      expect(handOf(s, used - 1)).toContain(names(s, [s.radio[used - 1]!.card])[0])
      sound(s)
    }
    // every player has communicated: nobody may before the attempt ends
    expect(run("communicate", s)).toEqual(s)
  })

  it("`communicate` waits for the trick the disruption allows, lays no place in a dead zone, and skips the member with no radio of mission 11", () => {
    const disrupted = run("communicate", newState(4, seedOf(7), 18))
    expect(disrupted.tricks.length).toBeGreaterThanOrEqual(1)
    expect(disrupted.radio.some((radio) => radio !== null)).toBe(true)
    const dead = run("communicate", newState(4, seedOf(7), 6))
    expect(dead.radio.find((radio) => radio !== null)!.place).toBeNull()
    const silenced = run("opening", newState(4, seedOf(7), 11))
    const after = run("communicate", silenced)
    expect(after.radio[silenced.named[0]!]).toBeNull()
    expect(after.radio.filter((radio) => radio !== null)).toHaveLength(1)
    sound(after)
  })

  it.each(SIZES)("`distress` sends the distress signal to the left at %i players: the pass waits for a card of each player", (n) => {
    const s = newState(n, seedOf(n), n === 5 ? 25 : 1)
    const after = run("distress", s)
    expect(after.distress).toBe(true)
    expect(after.side).toBe("left")
    expect(viewOf(after, null).phase).toEqual({ kind: "give", side: "left", given: [] })
    expect(waiting(after)).toEqual(after.seats)
    sound(after)
    // past the distress signal, nothing changes; in a later attempt, the pass is agreed again
    expect(run("distress", run("opening", s))).toEqual(run("opening", s))
    const again = run("distress", run("lost", run("opening", run("distress", s))))
    expect(again.attempt).toBe(2)
    expect(again.phase).toBe("give")
  })
})
