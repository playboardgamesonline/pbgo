import { playOn, playUntil } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { totalsOf } from "./machine"
import { results } from "./results"
import { bidAll, layout, names, newState, playKey, said, seedOf, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

// Two players (booklet, p. 15): three hands are dealt, the third Graybeard's ghost's, face down, played from the top. The validated readings 7 (he neither bids nor scores, his tricks count for nobody) and
// 8 (his card after an escape lead sets the lead suit) are coded as read.

/** Two players and the ghost: Bob dealt, so Ann leads the round's first trick. */
const table = (ann: Parameters<typeof layout>[0]["hands"][number], bob: Parameters<typeof layout>[0]["hands"][number], ghost: Parameters<typeof layout>[0]["ghost"], bids: number[] = [1, 1]): State =>
  layout({ hands: [ann, bob], ghost, bids })

const trickNames = (s: State) => viewOf(s, null).trick.map((play) => [play.playerId, play.card.type, play.as ?? "-"])

describe("the deal at two players (p. 15)", () => {
  it("deals three hands, the third Graybeard's ghost's pile, face down and seen by nobody", () => {
    const s = newState(2, seedOf(1))
    expect(s.hands.map((hand) => hand.length)).toEqual([1, 1])
    expect(s.ghost).toHaveLength(1)
    for (const viewer of ["ann", "bob", null]) {
      const view = viewOf(s, viewer)
      expect(view.ghost).toEqual({ cards: 1, tricks: 0 })
      expect(JSON.stringify(view)).not.toContain(String(s.ghost[0]))
    }
  })

  it("lets the two players take turns leading the first trick of a round (reading 1)", () => {
    let s = newState(2, seedOf(2))
    const leaders: string[] = []
    for (let round = 1; round <= 4; round++) {
      leaders.push(viewOf(s, null).firstLeader)
      s = playUntil(GAME, s, (next) => next.round > round, 500)
    }
    expect(leaders.slice(0, 4)).toEqual(leaders[0] === "ann" ? ["ann", "bob", "ann", "bob"] : ["bob", "ann", "bob", "ann"])
  })

  it("waits for the two players' bids only: the ghost neither bids nor scores (reading 7)", () => {
    const s = newState(2, seedOf(3))
    expect(waiting(s)).toEqual(["ann", "bob"])
    expect(Object.keys(s.bids).sort()).toEqual(["ann", "bob"])
  })
})

describe("the ghost's turn (p. 15)", () => {
  it("comes second in a trick a player leads: his top card is turned over at once, then the other player plays", () => {
    let s = table(["parrot-10", "map-2"], ["parrot-3", "chest-8"], ["chest-14", "map-9"])
    const turned = said(s, { type: "play", playerId: "ann", card: s.hands[0]![0]! })
    expect(turned.events.map(({ event }) => event.kind)).toEqual(["play", "play"])
    expect(turned.events[1]?.event).toMatchObject({ kind: "play", by: null, card: { type: "chest-14" } })
    s = turned.state
    expect(trickNames(s)).toEqual([["ann", "parrot-10", "-"], [null, "chest-14", "-"]])
    expect(waiting(s)).toEqual(["bob"])
    expect(viewOf(s, null).ghost).toEqual({ cards: 1, tricks: 0 })
  })

  it("never makes him follow the lead suit: his top card goes into the trick whatever it is", () => {
    let s = table(["parrot-10", "map-2"], ["map-3", "chest-8"], ["map-9", "parrot-1"])
    s = playKey(s, "ann", "parrot-10")
    expect(trickNames(s)[1]).toEqual([null, "map-9", "-"])
  })

  it("plays his Tigress as an Escape", () => {
    let s = table(["parrot-10", "map-2"], ["map-3", "chest-8"], ["tigress", "parrot-1"])
    s = playKey(s, "ann", "parrot-10")
    expect(trickNames(s)[1]).toEqual([null, "tigress", "escape"])
  })

  it("sets the lead suit with his card after an escape lead, which the other player must follow (reading 8)", () => {
    let s = table(["escape", "map-2"], ["parrot-3", "chest-8"], ["parrot-11", "map-9"])
    s = playKey(s, "ann", "escape")
    expect(viewOf(s, null).phase).toEqual({ kind: "play", player: "bob", led: "parrot" })
    expect(names(s, viewOf(s, "bob").me!.playable)).toEqual(["parrot-3"])
  })
})

describe("a trick the ghost wins (p. 15, reading 7)", () => {
  /** Ann leads, the ghost's Skull King takes the trick; he then leads his next card at once. */
  const ghostWins = () => {
    let s = table(["parrot-10", "map-2", "chest-1"], ["parrot-3", "chest-8", "map-1"], ["skull-king", "pirate-rosie", "jolly-roger-2"], [1, 1])
    s = playKey(s, "ann", "parrot-10")
    return said(s, { type: "play", playerId: "bob", card: s.hands[1]![0]! })
  }

  it("is his: it counts for nobody, and he leads the next trick at once", () => {
    const { state, events } = ghostWins()
    expect(events.map(({ event }) => event.kind)).toEqual(["play", "trick", "play"])
    expect(events[1]?.event).toMatchObject({ kind: "trick", winner: null, card: { type: "skull-king" } })
    expect(events[2]?.event).toMatchObject({ kind: "play", by: null, card: { type: "pirate-rosie" } })
    const view = viewOf(state, null)
    expect(view.ghost).toEqual({ cards: 1, tricks: 1 })
    expect(view.players.map((p) => p.tricks)).toEqual([0, 0])
  })

  it("lets the player who led the round's first trick play second, and the other third", () => {
    const { state } = ghostWins()
    expect(waiting(state)).toEqual(["ann"])
    const after = playKey(state, "ann", "map-2")
    expect(waiting(after)).toEqual(["bob"])
  })

  it("loses the bonus cards in it to the players, and the ghost has no place at the end", () => {
    let s = table(["pirate-harry"], ["parrot-1"], ["skull-king"], [1, 1])
    s = playKey(s, "ann", "pirate-harry")
    const scored = said(s, { type: "play", playerId: "bob", card: s.hands[1]![0]! }).events.find(({ event }) => event.kind === "scored")?.event
    expect(scored).toMatchObject({ bids: [1, 1], tricks: [0, 0], bonus: [0, 0], points: [-10, -10] })
    const over = playOn(GAME, bidAll(newState(2, seedOf(4))), 10_000)
    expect(results(over)?.players.map((p) => p.playerId).sort()).toEqual(["ann", "bob"])
    expect(totalsOf(over)).toHaveLength(2)
  })
})

describe("whole games at two players", () => {
  it("end, every trick of three cards, the ghost's pile empty with the hands", () => {
    for (let game = 0; game < 4; game++) {
      const s = playOn(GAME, newState(2, seedOf(10 + game)), 10_000)
      expect(GAME.isOver(s)).toBe(true)
      expect(s.ghost).toEqual([])
      for (const trick of s.taken) expect(trick).toHaveLength(3)
    }
  })
})
