import { SHARED_ERROR_CODES, progressOf } from "@pbgo/engine-kit"
import { deepFreeze, reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { newState, nominate, refusal, seedOf, voteAll, waiting, withPresident } from "./test-utils"
import { CLIENT_ACTIONS, OWN_ERROR_CODES, SECRET_HITLER_ERROR_CODES } from "./types"

describe("the definition", () => {
  it("seats 5 to 10, has no option and no line of score", () => {
    expect([GAME.id, GAME.minPlayers, GAME.maxPlayers]).toEqual(["secret-hitler", 5, 10])
    expect(GAME.options).toEqual({})
    expect(GAME.scoreLines).toEqual([])
    expect(GAME.clientActions).toEqual(CLIENT_ACTIONS)
  })

  it("lists its error codes once, the shared ones and its own, and names its own apart", () => {
    expect(new Set(SECRET_HITLER_ERROR_CODES).size).toBe(SECRET_HITLER_ERROR_CODES.length)
    const own = SECRET_HITLER_ERROR_CODES.filter((code) => !(SHARED_ERROR_CODES as readonly string[]).includes(code))
    expect(own).toEqual([...OWN_ERROR_CODES])
  })

  it("refuses junk with a code of its list", () => {
    const s = newState(5)
    for (const junk of [null, 3, {}, { type: "vote" }, { type: "fly", playerId: s.seats[0] }, { type: "nominate", playerId: 7 }]) {
      expect(SECRET_HITLER_ERROR_CODES).toContain(refusal(() => GAME.apply(s, junk as never)))
    }
  })

  it("never writes to the state it is given, and a refusal leaves it as it was", () => {
    const s = deepFreeze(withPresident(newState(6, seedOf(2)), 0))
    expect(() => GAME.apply(s, { type: "nominate", playerId: "ana", chancellor: "bob" })).not.toThrow()
    expect(refusal(() => GAME.apply(s, { type: "nominate", playerId: "ana", chancellor: "ana" }))).toBe("INVALID_TARGET")
  })

  it("waits for the voters in seat order, whatever the order of the keys of the stored votes", () => {
    const s = nominate(withPresident(newState(5, seedOf(1)), 0), "bob")
    const stored = reorderKeys(s)
    expect(waiting(stored)).toEqual(["ana", "bob", "cleo", "dan", "eva"])
    expect(GAME.view(stored, "ana")).toEqual(GAME.view(s, "ana"))
    expect(voteAll(stored, true)).toEqual(voteAll(s, true))
  })

  it("measures how far the game has come by the further track", () => {
    const s = newState(5)
    expect(GAME.progress!(s)).toBe(0)
    expect(GAME.progress!({ ...s, liberal: s.deck.slice(0, 2) })).toBe(40)
    expect(GAME.progress!({ ...s, fascist: s.deck.slice(0, 3) })).toBe(50)
    expect(progressOf(GAME, GAME.debug!.over!(s))).toBe(100)
  })
})
