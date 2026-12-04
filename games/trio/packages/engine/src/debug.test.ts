import { describe, expect, it } from "vitest"
import { debugCommands } from "./debug"
import { GAME } from "./game"
import { afterPutBack, failed } from "./machine"
import { results } from "./results"
import type { State } from "./types"
import { fromPlace, handNumbers, middleNumbers, newState, problems, seedOf, shownNumbers, trioNumbersOf, turnOf, viewLeaks, waiting } from "./test-utils"

const TABLES = [3, 4, 5, 6] as const
const run = (command: string, state: State) => debugCommands[command]!(state)

/** Each scenario at every table size, in both modes, over a few deals: the state it leaves is sound and shows nobody what they may not see. */
function everywhere(command: string, check: (after: State, before: State) => void, modes: readonly boolean[] = [false, true]) {
  for (const n of TABLES) {
    for (const spicy of modes) {
      for (let i = 0; i < 4; i++) {
        const before = newState(n, seedOf(i), spicy)
        const after = run(command, before)
        expect(after, `${command} changed nothing at ${n} players, ${spicy ? "Spicy" : "Simple"}, deal ${i}`).not.toEqual(before)
        expect(problems(after), `${command} at ${n} players`).toEqual([])
        expect(viewLeaks(after), `${command} at ${n} players`).toEqual([])
        check(after, before)
      }
    }
  }
}

describe("the debug commands (the board's panel and its sandbox)", () => {
  it("are the shared ones and the situations of the board", () => {
    expect(Object.keys(debugCommands)).toEqual(["turn", "over", "pair", "missed", "missedThird", "trios", "emptyHand", "oneToWin", "threeTrios", "sevens", "spicy", "connectedToWin", "connected"])
  })

  it("turn: plays the whole turn of the player of the turn", () => {
    const state = newState(4, seedOf(1))
    const after = run("turn", state)
    expect(waiting(after)).not.toEqual(waiting(state))
    expect(problems(after)).toEqual([])
  })

  it("over: plays the game to its end", () => {
    for (const n of TABLES) expect(GAME.isOver(run("over", newState(n, seedOf(n))))).toBe(true)
  })

  it("pair: two cards of one number on show, one from the middle and one from the end of a hand, the third still to find", () => {
    everywhere("pair", (after) => {
      const [a, b] = shownNumbers(after)
      expect(shownNumbers(after)).toHaveLength(2)
      expect(a).toBe(b)
      expect(a).not.toBe(7)
      expect(after.shown.map((shown) => ("place" in shown ? "middle" : "hand"))).toEqual(["middle", "hand"])
      expect(waiting(after)).toEqual([turnOf(after)])
    })
  })

  it("missed: a turn that has just ended on two different numbers, its cards on show until the next player begins", () => {
    everywhere("missed", (after, before) => {
      expect(failed(after)).toBe(true)
      expect(after.shown).toHaveLength(2)
      expect(turnOf(after)).not.toBe(turnOf(before))
    })
  })

  it("missedThird: a pair, then a card of another number: the turn ended on its third card", () => {
    everywhere("missedThird", (after) => {
      const numbers = shownNumbers(after)
      expect(numbers).toHaveLength(3)
      expect(numbers[0]).toBe(numbers[1])
      expect(numbers[2]).not.toBe(numbers[0])
      expect(failed(after)).toBe(true)
    })
  })

  it("trios: every player has won one trio, none of them the 7s, some places of the middle are empty, and nobody has won", () => {
    everywhere("trios", (after) => {
      for (const id of after.seats) {
        expect(trioNumbersOf(after, id)).toHaveLength(1)
        expect(trioNumbersOf(after, id)).not.toContain(7)
      }
      expect(middleNumbers(after)).toContain(null)
      expect(GAME.isOver(after)).toBe(false)
    })
  })

  it("emptyHand: the player of the turn has no card left and still plays", () => {
    everywhere("emptyHand", (after) => {
      expect(handNumbers(after, turnOf(after))).toEqual([])
      expect(waiting(after)).toEqual([turnOf(after)])
      expect(GAME.isOver(after)).toBe(false)
      expect(() => fromPlace(after, turnOf(after), after.middle.findIndex((card) => card !== null))).not.toThrow()
    })
  })

  it("oneToWin: Simple, the player of the turn has won two trios and the three cards of a third number are in reach", () => {
    everywhere("oneToWin", (after) => {
      const me = turnOf(after)
      expect(after.options.spicy).toBe(false)
      expect(trioNumbersOf(after, me)).toHaveLength(2)
      expect(GAME.isOver(after)).toBe(false)
      expect(GAME.isOver(run("threeTrios", after))).toBe(false) // a scenario of a fresh deal only: a game under way is left as it is
    })
  })

  it("threeTrios: Simple, the game won with three trios", () => {
    everywhere("threeTrios", (after) => {
      expect(GAME.isOver(after)).toBe(true)
      expect(results(after)!.goal).toBe("trios")
    })
  })

  it("sevens: the game won with the 7 trio, in either mode", () => {
    everywhere("sevens", (after) => {
      expect(results(after)!.goal).toBe("sevens")
      expect(trioNumbersOf(after, results(after)!.winners[0]!)).toEqual([7])
    })
  })

  it("spicy: the Spicy mode on the same deal, nothing won yet", () => {
    everywhere(
      "spicy",
      (after, before) => {
        expect(after.options.spicy).toBe(true)
        expect(after.hands).toEqual(before.hands)
        expect(after.middle).toEqual(before.middle)
      },
      [false],
    )
  })

  it("connectedToWin: Spicy, the player of the turn holds a trio and the three cards of a number connected to it are in reach", () => {
    everywhere("connectedToWin", (after) => {
      expect(after.options.spicy).toBe(true)
      expect(trioNumbersOf(after, turnOf(after))).toEqual([2])
      // counted as the next reveal finds the table: a turn that failed may have left one of them on show
      expect(middleNumbers(afterPutBack(after)).filter((number) => number === 5)).toHaveLength(3)
      expect(GAME.isOver(after)).toBe(false)
    })
  })

  it("connected: Spicy, the game won with two connected trios", () => {
    everywhere("connected", (after) => {
      expect(results(after)!.goal).toBe("connected")
      expect(trioNumbersOf(after, results(after)!.winners[0]!)).toEqual([2, 5])
    })
  })

  it("leave a game that is over as it is, and a game under way when they need a fresh deal", () => {
    const over = run("over", newState(3, seedOf(2)))
    for (const command of Object.keys(debugCommands)) expect(run(command, over), command).toEqual(over)
    const underWay = run("trios", newState(4, seedOf(3)))
    for (const command of ["trios", "emptyHand", "oneToWin", "threeTrios", "sevens", "spicy", "connectedToWin", "connected"]) expect(run(command, underWay), command).toEqual(underWay)
  })

  it("play by the rules: each situation is reached by reveals a player could make, from a deal that could have been dealt", () => {
    // every hand of the situation is sorted and as long as the deal allows, every card in one place: `problems` checks it, above, for every table
    for (const command of ["trios", "connected"]) {
      const after = run(command, newState(5, seedOf(7)))
      expect(after.hands.flat().length + after.middle.filter((card) => card !== null).length + after.shown.length + after.won.flat().length).toBe(36)
    }
  })
})
