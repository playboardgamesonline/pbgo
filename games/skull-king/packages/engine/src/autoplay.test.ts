import { playFor, playOn } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { autoPlayFor, autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import { MAX_PLAYERS, MIN_PLAYERS } from "./setup"
import { act, bidAll, layout, names, newState, problems, refusal, seedOf, waiting } from "./test-utils"

// Playing for an absent player (docs/engine/01-the-game/03-turns.md): one move of a player the game waits for, legal and always the same; `NOT_WAITING` for anybody else.

describe("who is played for", () => {
  it("plays for a player the game waits for, and refuses anybody else with NOT_WAITING", () => {
    let s = newState(4, seedOf(1))
    s = act(s, { type: "bid", playerId: "bob", amount: 0 })
    expect(refusal(() => autoPlayFor(s, "bob"))).toBe("NOT_WAITING")
    expect(refusal(() => autoPlayFor(s, "zed"))).toBe("NOT_WAITING")
    const played = playFor(GAME, s, "cid")
    expect(waiting(played)).toEqual(["ann", "dee"])
    expect(refusal(() => playFor(GAME, played, "cid"))).toBe("NOT_WAITING")
  })

  it("is the same every time for the same state, and says what it did", () => {
    const s = bidAll(newState(5, seedOf(2)))
    const [first] = waiting(s)
    expect(autoPlayFor(s, first!)).toEqual(autoPlayFor(s, first!))
    expect(autoPlayStep(s, first!).state).toEqual(autoPlayFor(s, first!))
    expect(autoPlayStep(s, first!).events[0]?.event).toMatchObject({ kind: "play", by: first })
  })
})

describe("what is played", () => {
  it("bids the character cards of the hand: the Skull King, the Pirates, the Tigress and the Mermaids", () => {
    const s = layout({ hands: [["skull-king", "pirate-rosie", "tigress", "mermaid-alyra", "escape", "parrot-14"], ["map-1", "map-2", "map-3", "map-4", "map-5", "map-6"], ["chest-1", "chest-2", "chest-3", "chest-4", "chest-5", "chest-6"]] })
    expect(autoPlayFor(s, "ann").bids.ann).toBe(4)
    expect(autoPlayFor(s, "bob").bids.bob).toBe(0)
  })

  it("plays its strongest card while it wants a trick, and its weakest once it has its bid", () => {
    const hands = [["parrot-3", "skull-king", "escape"], ["map-1", "map-2", "map-3"], ["chest-1", "chest-2", "chest-3"]] as const
    const wanting = layout({ hands: hands.map((hand) => [...hand]), bids: [1, 0, 0] })
    const played = autoPlayFor(wanting, "ann")
    expect(names(played, played.trick.map((play) => play.card))).toEqual(["skull-king"])
    const content = layout({ hands: hands.map((hand) => [...hand]), bids: [0, 0, 0] })
    const weak = autoPlayFor(content, "ann")
    expect(names(weak, weak.trick.map((play) => play.card))).toEqual(["escape"])
  })

  it("deals between two rounds", () => {
    const s = layout({ hands: [[], [], []], round: 1, taken: [[[0, "parrot-1"], [1, "parrot-2"], [2, "parrot-3"]]], bids: [0, 1, 0], sheet: [] })
    const ended = { ...s, sheet: [{ bids: [0, 1, 0], tricks: [0, 0, 1], bonus: [0, 0, 0] }] }
    expect(waiting(ended)).toEqual(["ann"])
    expect(autoPlayFor(ended, "ann").round).toBe(2)
  })
})

describe("a table of absent players", () => {
  it(`plays every game to its end, from ${MIN_PLAYERS} to ${MAX_PLAYERS} players, through sound states`, () => {
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
      let s = newState(n, seedOf(n))
      for (let i = 0; i < 2_000 && !GAME.isOver(s); i++) {
        s = playOn(GAME, s, 1)
        expect(problems(s), `${n} players, step ${i}`).toEqual([])
      }
      expect(GAME.isOver(s), `${n} players`).toBe(true)
    }
  })
})
