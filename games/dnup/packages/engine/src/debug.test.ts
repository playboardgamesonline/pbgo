import { cardOf } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { cardsInPlay } from "./catalogue"
import { debugCommands } from "./debug"
import { GAME } from "./game"
import { handNames, layout, newState, problems, seedOf, setNames, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

// The debug panel: development only. Each command is a function of a state, and leaves a state the rules could have reached.

const run = (command: string, state: State) => debugCommands[command]!(state)

/** Every card of the table is in exactly one place, whatever the command did, and the state is sound. */
const sound = (state: State) => {
  expect(problems(state)).toEqual([])
  const placed = [...state.hands.flat(), ...state.areas.flat(2), ...state.discard].map((id) => cardOf(state.ids, id))
  expect(placed.sort((a, b) => a - b)).toEqual(cardsInPlay(state.seats.length))
}

describe("the commands that play", () => {
  it("`turn` plays the current turn out, as an absent player would: the next turn waits", () => {
    for (const n of [2, 3, 4, 5]) {
      const state = newState(n, seedOf(n))
      const after = run("turn", state)
      expect(after).not.toEqual(state)
      expect(viewOf(after, null).phase.kind).toBe("turn")
      sound(after)
    }
  })

  it("`turn` deals the next round between two rounds", () => {
    const between = layout({ players: 3, hands: { cleo: ["3/7"] }, finishers: ["ana", "bob"], won: { ana: 2, bob: 1 } })
    expect(run("turn", between).round).toBe(2)
  })

  it("`round` plays the round out to its end, and from a round that is over deals the next one and plays it out too", () => {
    for (const n of [2, 3, 4, 5]) {
      const first = run("round", newState(n, seedOf(10 + n)))
      expect(first.finishers.length, `${n} players`).toBe(GAME.isOver(first) ? first.finishers.length : n === 2 ? 1 : 2)
      sound(first)
      if (GAME.isOver(first)) continue
      const second = run("round", first)
      expect(second.round).toBe(first.round + 1)
      sound(second)
    }
  })

  it("`over` plays the game to the end, with results", () => {
    for (const n of [2, 3, 4, 5]) {
      const after = run("over", newState(n, seedOf(20 + n)))
      expect(GAME.isOver(after), `${n} players`).toBe(true)
      expect(viewOf(after, null).results?.winners).toHaveLength(1)
      sound(after)
    }
  })

  it("`firstOut` plays on until a player has played their last cards: at three to five players their set stays on the table", () => {
    let lingered = 0
    for (let i = 0; i < 8; i++) {
      const after = run("firstOut", newState(4, seedOf(30 + i)))
      expect(after.finishers.length).toBeGreaterThan(0)
      if (after.finishers.length === 1 && after.areas[after.finishers[0]!]![0]!.length > 0) lingered++
      sound(after)
    }
    expect(lingered).toBeGreaterThan(0)
  })

  it("leave a game that is over as it is", () => {
    const over = run("over", newState(3, seedOf(5)))
    for (const command of Object.keys(debugCommands)) expect(run(command, over), command).toEqual(over)
  })
})

describe("the commands that rig the table", () => {
  it("`lastCard` leaves the player of the turn one card, one they may play now when there is one", () => {
    for (let i = 0; i < 8; i++) {
      for (const n of [2, 3, 4, 5]) {
        const state = run("turn", newState(n, seedOf(40 + i)))
        const player = waiting(state)!
        const single = viewOf(state, player).me!.moves!.play.some((entry) => entry.sizes.includes(1))
        const after = run("lastCard", state)
        expect(after.hands[after.turn.seat]).toHaveLength(1)
        // when a card of the hand could be played alone, the card kept is one: playing it is the last move of the hand
        expect(viewOf(after, player).me!.moves!.play.length > 0, `${n} players, seed ${i}`).toBe(single)
        sound(after)
      }
    }
    const state = layout({ players: 3, hands: { ana: ["3/9", "9/1", "2/4"], bob: ["2/4"], cleo: ["1/6"] }, sets: { bob: ["7/4"] }, turn: { player: "ana" } })
    expect(handNames(run("lastCard", state), "ana")).toEqual(["9/1"])
  })

  it("`beatable` lays a set of one in front of an opponent that the player of the turn can beat", () => {
    const state = layout({ players: 3, hands: { ana: ["3/9", "9/1"], bob: ["2/4", "6/1"], cleo: ["1/6", "5/7"] }, turn: { player: "ana" } })
    const after = run("beatable", state)
    expect(setNames(after, "bob")).toEqual(["2/4"])
    expect(handNames(after, "bob")).toEqual(["6/1"])
    expect(viewOf(after, "ana").me!.moves!.play).toContainEqual({ value: 9, sizes: [1] })
    sound(after)
    // a set of one on the table already: nothing changes
    const taken = layout({ players: 3, hands: { ana: ["3/9", "9/1"], bob: ["2/4", "6/1"], cleo: ["1/6", "5/7"] }, sets: { cleo: ["8/4"] }, turn: { player: "ana" } })
    expect(run("beatable", taken)).toEqual(taken)
    for (let i = 0; i < 8; i++) sound(run("beatable", run("turn", newState(2 + (i % 4), seedOf(50 + i)))))
  })

  it("`nearWin` leaves the first seat one letter token, or one round, short of winning", () => {
    const three = run("nearWin", newState(3))
    expect(three.won).toEqual([3, 0, 0])
    expect(run("nearWin", newState(2)).won).toEqual([1, 0])
    expect(GAME.isOver(three)).toBe(false)
    sound(three)
  })
})
