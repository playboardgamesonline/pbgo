import { playFor, playOn, waitingPlayers } from "@pbgo/engine-kit"
import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { CATALOGUE } from "./catalogue"
import { GAME } from "./game"
import { card, handOfPlayer, layout, newState, players, problems, seedOf } from "./test-utils"

const refused = (run: () => unknown) => {
  try {
    run()
  } catch (error) {
    return (error as { code?: string }).code ?? error
  }
  return null
}

describe("GAME.autoPlayFor (an absent player)", () => {
  it("plays the whole turn of the player of the turn, whichever zones that takes", () => {
    const state = newState(3)
    const [active] = waitingPlayers(GAME, state)
    const next = playFor(GAME, state, active!)
    expect(waitingPlayers(GAME, next)).not.toContain(active)
    expect(next.zones).toEqual([])
    // three cards went from the hand to the table or a domain, and three came back from the deck
    expect(next.table.length + next.domains.flat().length + next.eliminated.length).toBe(3)
    expect(handOfPlayer(next, active!)).toHaveLength(3)
    expect(problems(next)).toEqual([])
  })

  it("plays a turn of fewer cards when the hand runs out, and ends the game when nobody holds a card", () => {
    const state = layout({ players: 2, hands: { ana: [card("hare")], bob: [card("stag")] } })
    const afterAna = playFor(GAME, state, "ana")
    expect(afterAna.table.length + afterAna.domains.flat().length).toBe(1)
    expect(GAME.isOver(playFor(GAME, afterAna, "bob"))).toBe(true)
  })

  it("refuses a player the game is not waiting for", () => {
    const state = newState(3)
    const waiting = waitingPlayers(GAME, state)[0]!
    const other = players(3).find((player) => player.id !== waiting)!.id
    expect(refused(() => GAME.autoPlayFor!(state, other))).toBe("NOT_WAITING")
    expect(refused(() => playFor(GAME, state, other))).toBe("NOT_WAITING")
    expect(refused(() => GAME.autoPlayFor!(state, "ghost"))).toBe("NOT_WAITING")
    expect(refused(() => GAME.autoPlayFor!(GAME.debug!.over!(state), waiting))).toBe("NOT_WAITING")
  })

  it("leaves the state it was given untouched", () => {
    const state = deepFreeze(newState(3))
    expect(() => playFor(GAME, state, waitingPlayers(GAME, state)[0]!)).not.toThrow()
  })

  it("says what it did, as `autoPlayStep`, and the state is the same", () => {
    const state = newState(3, seedOf(4))
    const [active] = waitingPlayers(GAME, state)
    const played = GAME.autoPlayStep!(state, active!)
    expect(played.state).toEqual(GAME.autoPlayFor!(state, active!))
    const types = played.events.map(({ event }) => event.type)
    expect(types.filter((type) => type === "cardPlayed")).toHaveLength(3)
    expect(types.at(-1)).toBe("draw")
  })

  it("can play a whole table of absent players to the end at every size", () => {
    for (const n of [2, 3, 4, 5]) {
      const over = playOn(GAME, newState(n, seedOf(n)))
      expect(GAME.isOver(over)).toBe(true)
      expect(over.read.every(Boolean)).toBe(true)
      expect(problems(over)).toEqual([])
    }
  })
})

describe("GAME.debug", () => {
  it("`turn` plays the turn that is going on", () => {
    const next = GAME.debug!.turn!(newState(3))
    expect(next.zones).toEqual([])
    expect(next.table.length + next.domains.flat().length + next.eliminated.length).toBe(3)
  })

  it("`over` plays the game to the end and leaves a game that is over as it is", () => {
    const over = GAME.debug!.over!(newState(3))
    expect(GAME.isOver(over)).toBe(true)
    expect(GAME.debug!.over!(over)).toEqual(over)
    expect(GAME.debug!.turn!(over)).toEqual(over)
  })

  it.each([
    ["guardInHand", "guard-"],
    ["assassinInHand", "assassin-"],
  ])("`%s` gives the active player that role, and every card stays in one place", (command, key) => {
    for (let seed = 1; seed <= 20; seed++) {
      const state = GAME.debug![command]!(GAME.setup({ players: players(3), options: {}, seed }))
      expect(state.hands[state.active]!.some((id) => CATALOGUE[state.ids.indexOf(id)]!.startsWith(key))).toBe(true)
      expect(problems(state)).toEqual([])
    }
  })
})
