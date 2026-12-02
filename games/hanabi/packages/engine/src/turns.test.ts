import { deepFreeze, reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { HANABI_ERROR_CODES } from "./types"
import { cardIn, discardCard, layout, newState, playCard, problems, refusal, turnOf, waiting } from "./test-utils"

describe("a turn (2019 rulebook, p. 2)", () => {
  it("waits for one player at a time, the player of the turn", () => {
    for (let n = 2; n <= 5; n++) {
      const s = newState(n)
      expect(waiting(s)).toEqual([turnOf(s)])
    }
  })

  it("goes clockwise: after a seat, the next one, and after the last seat, the first", () => {
    let s = layout({ players: 3, turn: "bob", clues: 7, hands: { bob: ["white-1", "red-1", "blue-1", "yellow-1", "green-1"], cleo: ["white-1", "red-1", "blue-1", "yellow-1", "green-1"] } })
    s = discardCard(s, "bob", "white-1")
    expect(turnOf(s)).toBe("cleo")
    s = playCard(s, "cleo", "red-1")
    expect(turnOf(s)).toBe("ana")
  })

  it("takes one action, and only one: the turn has passed once the card is played or discarded", () => {
    const s = layout({ players: 2, turn: "ana", hands: { ana: ["white-1", "white-1", "red-2", "blue-3", "green-4"] } })
    const after = playCard(s, "ana", "white-1")
    expect(refusal(() => step(after, { type: "play", playerId: "ana", card: cardIn(after, "ana", "white-1") }))).toBe("NOT_YOUR_TURN")
  })

  it("refuses the action of a player whose turn it is not with NOT_YOUR_TURN, and a player who is not at the table with UNKNOWN_PLAYER", () => {
    const s = layout({ players: 3, turn: "ana", hands: { bob: ["white-1", "red-1", "blue-1", "yellow-1", "green-1"] } })
    expect(refusal(() => step(s, { type: "play", playerId: "bob", card: cardIn(s, "bob", "white-1") }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => step(s, { type: "play", playerId: "zoe", card: cardIn(s, "bob", "white-1") }))).toBe("UNKNOWN_PLAYER")
  })

  it("refuses a malformed action with INVALID_ACTION and a card the player does not hold with UNKNOWN_CARD", () => {
    const s = layout({ players: 2, turn: "ana", hands: { bob: ["white-1", "red-1", "blue-1", "yellow-1", "green-1"] } })
    expect(refusal(() => step(s, { type: "pass", playerId: "ana" } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(s, { type: "play", playerId: "ana" } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(s, { type: "play", playerId: "ana", card: "white-1" } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(s, { type: "play", playerId: "ana", card: 1.5 } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(s, null as never))).toBe("INVALID_ACTION")
    // the card is a card of the game, but in another hand: the player cannot name a card they do not hold
    expect(refusal(() => step(s, { type: "play", playerId: "ana", card: cardIn(s, "bob", "white-1") }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => step(s, { type: "discard", playerId: "ana", card: s.deck[0]! }))).toBe("UNKNOWN_CARD")
  })

  it("refuses every action once the game is over with GAME_OVER", () => {
    const s = layout({ players: 2, turn: "ana", mistakes: 2, hands: { ana: ["red-3", "white-1", "white-1", "white-1", "blue-1"] } })
    const over = playCard(s, "ana", "red-3")
    expect(GAME.isOver(over)).toBe(true)
    expect(waiting(over)).toEqual([])
    expect(refusal(() => step(over, { type: "play", playerId: "bob", card: over.hands[1]![0]!.id }))).toBe("GAME_OVER")
  })

  it("never writes to the state it is given, and a refusal leaves it as it was", () => {
    const s = deepFreeze(layout({ players: 3, turn: "ana", clues: 6, hands: { ana: ["white-1", "white-2", "red-1", "blue-5", "green-1"] } }))
    const before = JSON.stringify(s)
    playCard(s, "ana", "white-1")
    discardCard(s, "ana", "blue-5")
    expect(refusal(() => step(s, { type: "play", playerId: "bob", card: s.hands[1]![0]!.id }))).toBe("NOT_YOUR_TURN")
    expect(JSON.stringify(s)).toBe(before)
  })

  it("waits for the same player and plays the same once jsonb has reordered the keys of the state", () => {
    const s = newState(4)
    const stored = reorderKeys(s)
    expect(waiting(stored)).toEqual(waiting(s))
    const card = s.hands[s.turn]![0]!.id
    expect(step(stored, { type: "play", playerId: turnOf(s), card })).toEqual(step(s, { type: "play", playerId: turnOf(s), card }))
  })

  it("keeps every state sound after the moves of a turn", () => {
    let s = layout({ players: 2, turn: "ana", clues: 5, hands: { ana: ["white-1", "white-2", "red-1", "blue-5", "green-1"], bob: ["white-2", "red-1", "red-2", "yellow-1", "green-1"] } })
    s = playCard(s, "ana", "white-1")
    s = playCard(s, "bob", "white-2")
    s = discardCard(s, "ana", "blue-5")
    expect(problems(s)).toEqual([])
  })

  it("lists every code it refuses with once", () => {
    expect(new Set(HANABI_ERROR_CODES).size).toBe(HANABI_ERROR_CODES.length)
  })
})
