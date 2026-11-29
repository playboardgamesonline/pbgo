import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { cardIn, discardCard, giveClue, handNames, handOf, layout, playCard, problems, refusal, turnOf, viewOf, waiting } from "./test-utils"

/** A table of three, ana's turn, bob holding a white 1, a red 2, a blue 3, a yellow 4 and a green 5, from the left. */
const table = () => layout({ players: 3, turn: "ana", clues: 7, hands: { bob: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })

describe("the order of a hand (2019 rulebook, pp. 2, 4, 7; the readings validated for the order of a hand)", () => {
  it("is one row that every player sees in the same order", () => {
    const s = table()
    const rows = ["ana", "bob", "cleo", null].map((viewer) => viewOf(s, viewer).hands[1]!.cards.map((card) => card.id))
    for (const row of rows) expect(row).toEqual(handOf(s, "bob").map((card) => card.id))
  })

  it("takes a drawn card at its left end, the other cards keeping their order", () => {
    const s = layout({ players: 2, turn: "bob", clues: 7, deck: ["red-1"], hands: { bob: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    expect(handNames(discardCard(s, "bob", "blue-3"), "bob")).toEqual(["red-1", "white-1", "red-2", "yellow-4", "green-5"])
  })
})

describe("moving a card of one's own hand (p. 7)", () => {
  it("puts the card at the place asked, counted from the left end from 0, the others keeping their order", () => {
    const s = table()
    const id = cardIn(s, "bob", "green-5")
    expect(handNames(step(s, { type: "move", playerId: "bob", card: id, position: 0 }).state, "bob")).toEqual(["green-5", "white-1", "red-2", "blue-3", "yellow-4"])
    expect(handNames(step(s, { type: "move", playerId: "bob", card: cardIn(s, "bob", "white-1"), position: 4 }).state, "bob")).toEqual(["red-2", "blue-3", "yellow-4", "green-5", "white-1"])
    expect(handNames(step(s, { type: "move", playerId: "bob", card: cardIn(s, "bob", "red-2"), position: 2 }).state, "bob")).toEqual(["white-1", "blue-3", "red-2", "yellow-4", "green-5"])
    expect(handNames(step(s, { type: "move", playerId: "bob", card: id, position: 4 }).state, "bob")).toEqual(handNames(s, "bob"))
  })

  it("may be done at any moment, on the player's turn or not: it is no action of a turn, costs nothing, ends no turn and says nothing in the log", () => {
    const s = table()
    expect(turnOf(s)).toBe("ana")
    const { state, events } = step(s, { type: "move", playerId: "bob", card: cardIn(s, "bob", "green-5"), position: 0 })
    expect(events).toEqual([])
    expect([turnOf(state), state.clues, state.mistakes, state.deck.length]).toEqual(["ana", 7, 0, s.deck.length])
    expect(waiting(state)).toEqual(["ana"])
    // the player of the turn may do it too, and their turn goes on
    const mine = step(s, { type: "move", playerId: "ana", card: handOf(s, "ana")[0]!.id, position: 3 }).state
    expect(turnOf(mine)).toBe("ana")
    expect(problems(state)).toEqual([])
  })

  it("carries the notes and the shift of the card with it", () => {
    let s = giveClue(table(), "ana", "bob", { color: "blue" })
    s = step(s, { type: "shift", playerId: "bob", card: cardIn(s, "bob", "blue-3"), shifted: true }).state
    s = step(s, { type: "move", playerId: "bob", card: cardIn(s, "bob", "blue-3"), position: 0 }).state
    expect(handOf(s, "bob")[0]).toMatchObject({ color: "blue", shifted: true })
    expect(handOf(s, "bob").slice(1).map((card) => card.notColors)).toEqual([["blue"], ["blue"], ["blue"], ["blue"]])
    expect(problems(s)).toEqual([])
  })

  it("is the player's own hand only: another player's card is UNKNOWN_CARD, a stranger UNKNOWN_PLAYER", () => {
    const s = table()
    expect(refusal(() => step(s, { type: "move", playerId: "cleo", card: cardIn(s, "bob", "green-5"), position: 0 }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => step(s, { type: "move", playerId: "zoe", card: cardIn(s, "bob", "green-5"), position: 0 }))).toBe("UNKNOWN_PLAYER")
  })

  it("is to a place of the row: anything else is INVALID_NUMBER, and a move with no place or no card INVALID_ACTION", () => {
    const s = table()
    const id = cardIn(s, "bob", "green-5")
    for (const position of [-1, 5, 1.5, "0", null]) expect(refusal(() => step(s, { type: "move", playerId: "bob", card: id, position } as never)), String(position)).toBe("INVALID_NUMBER")
    expect(refusal(() => step(s, { type: "move", playerId: "bob", card: id } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(s, { type: "move", playerId: "bob", position: 0 } as never))).toBe("INVALID_ACTION")
  })

  it("is refused once the game is over, with GAME_OVER", () => {
    const s = layout({ players: 2, turn: "ana", mistakes: 2, hands: { ana: ["red-3", "white-1", "white-1", "white-1", "blue-1"] } })
    const over = playCard(s, "ana", "red-3")
    expect(GAME.isOver(over)).toBe(true)
    expect(refusal(() => step(over, { type: "move", playerId: "bob", card: handOf(over, "bob")[0]!.id, position: 1 }))).toBe("GAME_OVER")
  })
})

describe("shifting a card of one's own hand slightly out of line (p. 7)", () => {
  it("shifts it, and puts it back in line, in view of every player, at any moment", () => {
    const s = table()
    const id = cardIn(s, "bob", "red-2")
    const shifted = step(s, { type: "shift", playerId: "bob", card: id, shifted: true })
    expect(shifted.events).toEqual([])
    expect(handOf(shifted.state, "bob").map((card) => card.shifted)).toEqual([false, true, false, false, false])
    for (const viewer of ["ana", "bob", "cleo", null]) expect(viewOf(shifted.state, viewer).hands[1]!.cards[1]!.shifted).toBe(true)
    expect(turnOf(shifted.state)).toBe("ana")
    const back = step(shifted.state, { type: "shift", playerId: "bob", card: id, shifted: false }).state
    expect(handOf(back, "bob").every((card) => !card.shifted)).toBe(true)
    // shifting a card that is shifted already changes nothing
    expect(step(shifted.state, { type: "shift", playerId: "bob", card: id, shifted: true }).state).toEqual(shifted.state)
  })

  it("is said with true or false: anything else is INVALID_ACTION, and another player's card UNKNOWN_CARD", () => {
    const s = table()
    const id = cardIn(s, "bob", "red-2")
    for (const shifted of [undefined, "yes", 1, null]) expect(refusal(() => step(s, { type: "shift", playerId: "bob", card: id, shifted } as never)), String(shifted)).toBe("INVALID_ACTION")
    expect(refusal(() => step(s, { type: "shift", playerId: "ana", card: id, shifted: true }))).toBe("UNKNOWN_CARD")
  })

  it("leaves the state when the card leaves the hand: a card drawn later lies in line", () => {
    let s = layout({ players: 2, turn: "bob", clues: 7, hands: { bob: ["white-1", "red-2", "blue-3", "yellow-4", "green-5"] } })
    s = step(s, { type: "shift", playerId: "bob", card: cardIn(s, "bob", "white-1"), shifted: true }).state
    s = playCard(s, "bob", "white-1")
    expect(handOf(s, "bob").map((card) => card.shifted)).toEqual([false, false, false, false, false])
  })

  it("never writes to the state it is given", () => {
    const s = deepFreeze(table())
    const before = JSON.stringify(s)
    step(s, { type: "shift", playerId: "bob", card: cardIn(s, "bob", "red-2"), shifted: true })
    step(s, { type: "move", playerId: "bob", card: cardIn(s, "bob", "red-2"), position: 0 })
    expect(JSON.stringify(s)).toBe(before)
  })
})
