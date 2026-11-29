import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { autoPlayFor } from "./autoplay"
import { CARDS, CATALOGUE } from "./catalogue"
import { debugCommands } from "./debug"
import { GAME } from "./game"
import { colorsOut, phaseOf } from "./machine"
import { layout, newState, problems, seedOf, waiting } from "./test-utils"
import type { State } from "./types"

// The debug panel (`GAME.debug`): commands that play the game on, and rigs that reach a situation of the board at once, each leaving a state the rules could have reached.

const run = (name: string, state: State) => debugCommands[name]!(state)
const colorsOf = (state: State, ids: readonly number[]) => ids.map((id) => CARDS[CATALOGUE[state.ids.indexOf(id)]!].color)

describe("the debug commands", () => {
  it("are the definition's", () => {
    expect(GAME.debug).toBe(debugCommands)
    expect(Object.keys(debugCommands)).toEqual(["turn", "round", "hand", "over", "wholeHand", "lastCard"])
  })

  it("play one turn for the player the game waits for, as an absent player is played for", () => {
    const state = newState(4, seedOf(2))
    expect(run("turn", state)).toEqual(autoPlayFor(state, waiting(state)[0]!))
  })

  it("play a round out: the middle is cleared, or the deal ends", () => {
    const after = run("round", newState(4, seedOf(3)))
    expect(["lead", "between", "over"]).toContain(phaseOf(after))
    if (phaseOf(after) === "lead") expect(after.discard.length).toBeGreaterThan(0)
    expect(problems(after)).toEqual([])
  })

  it("play a deal out to its points, and deal the next one first between two deals", () => {
    const ended = run("hand", newState(3, seedOf(4)))
    expect(["between", "over"]).toContain(phaseOf(ended))
    expect(ended.scores).toHaveLength(1)
    const next = run("hand", ended)
    expect(next.scores.length).toBe(GAME.isOver(ended) ? 1 : 2)
    expect(problems(next)).toEqual([])
  })

  it("play the game to its end", () => {
    for (let n = 2; n <= 6; n++) {
      const over = run("over", newState(n, seedOf(n)))
      expect(GAME.isOver(over), `${n} players`).toBe(true)
      expect(problems(over)).toEqual([])
    }
  })

  it("rig a hand of one colour for the leader, the size of every hand kept: they may lead it all and end the deal", () => {
    for (let n = 2; n <= 6; n++) {
      const state = newState(n, seedOf(n + 10))
      const rigged = run("wholeHand", state)
      const leader = rigged.turn
      expect(new Set(colorsOf(rigged, rigged.hands[leader]!)).size, `${n} players`).toBe(1)
      expect(rigged.hands.map((hand) => hand.length)).toEqual(state.hands.map((hand) => hand.length))
      expect(rigged.aside).toHaveLength(state.aside.length)
      expect(colorsOut(rigged)).toEqual(colorsOut(state))
      expect(problems(rigged)).toEqual([])
      expect(GAME.view(rigged, rigged.seats[leader]!).me?.wholeHand).toBe(true)
      const led = step(rigged, { type: "play", playerId: rigged.seats[leader]!, cards: [...rigged.hands[leader]!] })
      expect(phaseOf(led.state)).not.toBe("lead")
      expect(led.state.scores.at(-1)![leader]).toBe(0)
    }
  })

  it("rig one card left for the player of the turn, the others discarded: playing it ends the deal", () => {
    const state = newState(3, seedOf(5))
    const rigged = run("lastCard", state)
    expect(rigged.hands[rigged.turn]).toEqual([state.hands[state.turn]![0]])
    expect(rigged.discard).toHaveLength(8)
    expect(problems(rigged)).toEqual([])
    const led = step(rigged, { type: "play", playerId: rigged.seats[rigged.turn]!, cards: [...rigged.hands[rigged.turn]!] })
    expect(phaseOf(led.state)).toBe("between")
  })

  it("rig only at the moment they name: a hand of one colour on a lead, a last card in a deal", () => {
    const follow = layout({ hands: { bob: "r1 b2 g3" }, middle: "k9", turn: "bob" })
    expect(run("wholeHand", follow)).toEqual(follow)
    const between = layout({ hands: { ana: "", bob: "b1", cleo: "g1 g2" }, middle: "r9", turn: "bob", starter: "ana", scores: [[0, 1, 2]] })
    expect(run("lastCard", between)).toEqual(between)
    expect(run("wholeHand", between)).toEqual(between)
  })

  it("leave a game that is over as it is", () => {
    const over = run("over", newState(3, seedOf(6)))
    for (const name of Object.keys(debugCommands)) expect(run(name, over), name).toEqual(over)
  })
})
