import { describe, expect, it } from "vitest"
import { CATALOGUE } from "./catalogue"
import { debugCommands } from "./debug"
import { GAME } from "./game"
import { isTouched } from "./machine"
import { results } from "./results"
import type { State } from "./types"
import { cardIn, handNames, handOf, heightsOf, layout, names, newState, problems, seedOf, turnOf, waiting } from "./test-utils"

// The debug panel and the scenarios of the board's sandbox: development only. Each command is a function of a state, and leaves a state the rules could have
// reached, every card of the box in one place.

const run = (command: string, state: State) => debugCommands[command]!(state)

/** Every card of the box is in exactly one place, whatever the command did, and the notes are true. */
function sound(state: State) {
  expect(problems(state)).toEqual([])
  const placed = [...state.deck, ...state.hands.flat().map((card) => card.id), ...state.fireworks.flat(), ...state.discard]
  expect(names(state, placed).sort()).toEqual([...CATALOGUE].sort())
}

describe("the commands that play", () => {
  it("`turn` plays the turn out, as for an absent player: the next player is waited for", () => {
    const s = newState(4, seedOf(2))
    const after = run("turn", s)
    expect(waiting(after)).not.toEqual(waiting(s))
    sound(after)
  })

  it("`over` plays the game to its end, with results", () => {
    for (let n = 2; n <= 5; n++) {
      const after = run("over", newState(n, seedOf(n)))
      expect(GAME.isOver(after), `${n} players`).toBe(true)
      expect(results(after), `${n} players`).not.toBeNull()
      sound(after)
    }
  })
})

describe("the situations of the board", () => {
  it("`clued`: information given by the rules until every hand holds a card it pointed out, at every table size", () => {
    for (let n = 2; n <= 5; n++) {
      const s = newState(n, seedOf(n + 3))
      const after = run("clued", s)
      expect(after.hands.every((hand) => hand.some(isTouched)), `${n} players`).toBe(true)
      expect(after.clues, `${n} players`).toBeLessThan(8)
      expect(after.clues).toBeGreaterThan(0)
      sound(after)
    }
  })

  it("`noClues`: information given until the lid is empty, so that giving information is refused", () => {
    const after = run("noClues", newState(3, seedOf(1)))
    expect(after.clues).toBe(0)
    expect(GAME.view(after, null).can).toEqual({ clue: false, discard: true })
    sound(after)
  })

  it("`oneMistakeLeft`: two cards that fit no firework played, the game still going", () => {
    const after = run("oneMistakeLeft", newState(4, seedOf(5)))
    expect(after.mistakes).toBe(2)
    expect(GAME.isOver(after)).toBe(false)
    expect(after.discard.length).toBeGreaterThanOrEqual(2)
    sound(after)
  })

  it("`defeat`: the third red token, a game lost", () => {
    const after = run("defeat", newState(2, seedOf(6)))
    expect(results(after)).toMatchObject({ coop: "lost", ending: "mistakes", score: 0 })
    sound(after)
  })

  it("`lastCard`: one card left in the draw pile, the cards cut on the discard pile; the next draw begins the last round", () => {
    const s = newState(3, seedOf(7))
    const after = run("lastCard", s)
    expect(after.deck).toHaveLength(1)
    expect(after.discard).toHaveLength(s.deck.length - 1)
    expect(after.turnsLeft).toBeNull()
    sound(after)
    // the lid is full at the start: the player plays a card, and draws the last one
    const drew = GAME.apply(after, { type: "play", playerId: turnOf(after), card: after.hands[after.turn]![0]!.id })
    expect(GAME.isOver(drew)).toBe(false)
    expect([drew.deck.length, drew.turnsLeft]).toEqual([0, 3])
  })

  it("`lastRound`: the draw pile empty and the last round under way, every player to play once more", () => {
    const after = run("lastRound", newState(5, seedOf(8)))
    expect([after.deck.length, after.turnsLeft]).toEqual([0, 5])
    expect(GAME.view(after, null).turnsLeft).toBe(5)
    sound(after)
  })

  it("`fiveToPlay`: four fireworks complete and the fifth up to its 4, its 5 in the hand of the player of the turn", () => {
    const s = newState(3, seedOf(9))
    const after = run("fiveToPlay", s)
    expect(Object.values(heightsOf(after)).sort()).toEqual([4, 5, 5, 5, 5])
    expect(heightsOf(after).green).toBe(4)
    expect(handNames(after, turnOf(after))).toContain("green-5")
    expect(turnOf(after)).toBe(turnOf(s))
    sound(after)
    const won = GAME.apply(after, { type: "play", playerId: turnOf(after), card: cardIn(after, turnOf(after), "green-5") })
    expect(results(won)).toMatchObject({ coop: "won", ending: "fireworks", score: 25, rating: "legendary" })
  })

  it("`fiveToPlay` leaves out a colour that is complete already, and changes nothing once a 5 is discarded", () => {
    const greenDone = layout({ players: 3, clues: 7, fireworks: { green: 5 } })
    const after = run("fiveToPlay", greenDone)
    expect(heightsOf(after)).toEqual({ white: 5, red: 5, blue: 5, yellow: 4, green: 5 })
    expect(handNames(after, turnOf(after))).toContain("yellow-5")
    sound(after)
    const fiveGone = layout({ players: 3, clues: 7, discard: ["red-5"] })
    expect(run("fiveToPlay", fiveGone)).toBe(fiveGone)
  })

  it("`perfect`: the five fireworks completed, the last 5 played by the rules: a game won at 25", () => {
    const after = run("perfect", newState(4, seedOf(10)))
    expect(results(after)).toMatchObject({ coop: "won", ending: "fireworks", score: 25, rating: "legendary" })
    sound(after)
  })

  it("`rearranged`: the hand of the player of the turn moved about by its holder, a card shifted", () => {
    const s = newState(2, seedOf(11))
    const before = handOf(s, turnOf(s)).map((card) => card.id)
    const after = run("rearranged", s)
    const row = handOf(after, turnOf(after))
    expect(row.map((card) => card.id)).toEqual([before.at(-1), ...before.slice(0, -1)])
    expect(row.map((card) => card.shifted)).toEqual([false, true, false, false, false])
    expect(turnOf(after)).toBe(turnOf(s))
    sound(after)
  })

  it("leaves a game that is over as it is", () => {
    const over = run("defeat", newState(3, seedOf(12)))
    for (const command of Object.keys(debugCommands)) expect(run(command, over), command).toEqual(over)
  })
})
