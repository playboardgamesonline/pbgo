import { playOn, playUntil } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { totalsOf } from "./machine"
import { results } from "./results"
import { ROUNDS } from "./scoring"
import { act, cardIn, layout, names, newState, playKey, refusal, said, seedOf, viewOf, waiting } from "./test-utils"

// A round (booklet, pp. 4–7, 11–12): the tricks, each taken by its winner, who leads the next; the round scored after its last trick; the next round dealt by the player who led this one; ten rounds.

/** Round 2 at three players: Cid dealt, so Ann leads (p. 7). Ann and Bob bid 1, Cid 0. */
const round2 = () =>
  layout({
    hands: [
      ["parrot-5", "map-2"],
      ["parrot-9", "chest-1"],
      ["parrot-1", "map-14"],
    ],
    bids: [1, 1, 0],
  })

describe("a trick (p. 7)", () => {
  it("starts with the player on the dealer's left, then goes clockwise", () => {
    let s = round2()
    expect(waiting(s)).toEqual(["ann"])
    s = playKey(s, "ann", "parrot-5")
    expect(waiting(s)).toEqual(["bob"])
    s = playKey(s, "bob", "parrot-9")
    expect(waiting(s)).toEqual(["cid"])
  })

  it("is taken by the player of the best card, who keeps it apart and leads the next one", () => {
    let s = round2()
    s = playKey(s, "ann", "parrot-5")
    s = playKey(s, "bob", "parrot-9")
    const taken = said(s, { type: "play", playerId: "cid", card: cardIn(s, "cid", "parrot-1") })
    expect(taken.events.at(-1)?.event).toMatchObject({ kind: "trick", winner: "bob", card: { type: "parrot-9" } })
    expect(taken.state.taken).toHaveLength(1)
    expect(taken.state.trick).toEqual([])
    expect(waiting(taken.state)).toEqual(["bob"])
  })

  it("refuses a card out of turn, a card that is not in the hand, and a card during the bids", () => {
    const s = round2()
    expect(refusal(() => playKey(s, "bob", "parrot-9"))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => act(s, { type: "play", playerId: "ann", card: s.hands[1]![0]! }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => act(s, { type: "play", playerId: "ann", card: "parrot-5" as never }))).toBe("INVALID_ACTION")
    const bidding = layout({ hands: [["parrot-5"], ["parrot-9"], ["parrot-1"]] })
    expect(refusal(() => playKey(bidding, "ann", "parrot-5"))).toBe("INVALID_PHASE")
  })
})

describe("the end of a round (pp. 11–12)", () => {
  /** Round 2 played out: Bob takes both tricks, the second with the only Treasure Chest. */
  const played = () => {
    let s = round2()
    s = playKey(s, "ann", "parrot-5")
    s = playKey(s, "bob", "parrot-9")
    s = playKey(s, "cid", "parrot-1")
    s = playKey(s, "bob", "chest-1")
    s = playKey(s, "cid", "map-14")
    return said(s, { type: "play", playerId: "ann", card: s.hands[0]![0]! })
  }

  it("is scored after its last trick: each player's bid against the tricks they took", () => {
    const { state, events } = played()
    const scored = events.find(({ event }) => event.kind === "scored")?.event
    expect(scored).toEqual({ kind: "scored", round: 2, cards: 2, bids: [1, 1, 0], tricks: [0, 2, 0], bonus: [0, 0, 0], points: [-10, -10, 20] })
    expect(state.sheet).toHaveLength(2)
    expect(state.sheet[1]).toEqual({ bids: [1, 1, 0], tricks: [0, 2, 0], bonus: [0, 0, 0] })
    // round 1, filled in by the layout: Ann and Bob bid 0 and took nothing (+10 each), Cid bid 1 and took it (+20)
    expect(totalsOf(state)).toEqual([10 - 10, 10 - 10, 20 + 20])
  })

  it("leaves the round on the table and waits for the player who played first in it to deal the next (p. 11, reading 10)", () => {
    const { state } = played()
    expect(waiting(state)).toEqual(["ann"])
    expect(state.taken).toHaveLength(2)
    expect(refusal(() => act(state, { type: "deal", playerId: "bob" }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => act(round2(), { type: "deal", playerId: "ann" }))).toBe("INVALID_PHASE")
  })

  it("deals the next round with one card more, the deal moved one seat clockwise, all the cards under new ids", () => {
    const { state } = played()
    const dealt = said(state, { type: "deal", playerId: "ann" })
    const s = dealt.state
    expect([s.round, s.dealer]).toEqual([3, 0])
    expect(s.hands.map((hand) => hand.length)).toEqual([3, 3, 3])
    expect(s.taken).toEqual([])
    expect(waiting(s)).toEqual(["ann", "bob", "cid"])
    expect(dealt.events.map(({ event }) => event)).toEqual([{ kind: "round", number: 3, dealer: "ann", leader: "bob", cards: 3 }])
    expect(s.ids.filter((id) => state.ids.includes(id))).toEqual([])
  })
})

describe("the bonus points (p. 13)", () => {
  /** Round 1 at four players, the booklet's example: Lawrence (Ann) leads a yellow 14, Charlotte (Bob) plays a Pirate, Anne (Cid) the Skull King, Morgan (Dee) a Mermaid, and wins. */
  const example = (morgan: number) => {
    let s = layout({ hands: [["chest-14"], ["pirate-rosie"], ["skull-king"], ["mermaid-alyra"]], bids: [0, 0, 1, morgan] })
    s = playKey(s, "ann", "chest-14")
    s = playKey(s, "bob", "pirate-rosie")
    s = playKey(s, "cid", "skull-king")
    return said(s, { type: "play", playerId: "dee", card: cardIn(s, "dee", "mermaid-alyra") })
  }

  it("gives Morgan, who bid her trick, 10 for the yellow 14 and 40 for the Skull King taken with a Mermaid, and nothing for the Pirate", () => {
    const scored = example(1).events.find(({ event }) => event.kind === "scored")?.event
    expect(scored).toMatchObject({ tricks: [0, 0, 0, 1], bonus: [0, 0, 0, 50], points: [10, 10, -10, 70] })
  })

  it("gives no bonus to a player who missed their bid: Morgan had bid 0", () => {
    const scored = example(0).events.find(({ event }) => event.kind === "scored")?.event
    expect(scored).toMatchObject({ tricks: [0, 0, 0, 1], bonus: [0, 0, 0, 0], points: [10, 10, -10, -10] })
  })

  it("shows each player the cards of their tricks that earn a bonus once the round is scored (reading 6)", () => {
    const view = viewOf(example(1).state, null)
    expect(view.players.map((p) => p.captured?.map((face) => face.type))).toEqual([[], [], [], ["chest-14", "skull-king"]])
    const playing = layout({ hands: [["chest-14", "escape"], ["pirate-rosie", "escape"], ["skull-king", "escape"], ["mermaid-alyra", "escape"]], bids: [0, 0, 1, 1] })
    expect(viewOf(playing, null).players.map((p) => p.captured)).toEqual([null, null, null, null])
  })

  it("counts the Tigress played as a Pirate as a Pirate: 30 when the Skull King takes her (reading 5)", () => {
    let s = layout({ hands: [["tigress"], ["skull-king"], ["parrot-1"]], bids: [0, 1, 0] })
    s = playKey(s, "ann", "tigress", "pirate")
    s = playKey(s, "bob", "skull-king")
    const scored = said(s, { type: "play", playerId: "cid", card: cardIn(s, "cid", "parrot-1") }).events.find(({ event }) => event.kind === "scored")?.event
    expect(scored).toMatchObject({ bonus: [0, 30, 0], points: [10, 50, 10] })
  })

  it("gives nothing for the Tigress played as an Escape, whoever takes her (the FAQ)", () => {
    let s = layout({ hands: [["tigress"], ["skull-king"], ["parrot-1"]], bids: [0, 1, 0] })
    s = playKey(s, "ann", "tigress", "escape")
    s = playKey(s, "bob", "skull-king")
    const scored = said(s, { type: "play", playerId: "cid", card: cardIn(s, "cid", "parrot-1") }).events.find(({ event }) => event.kind === "scored")?.event
    expect(scored).toMatchObject({ bonus: [0, 0, 0], points: [10, 20, 10] })
  })
})

describe("a game (pp. 3, 11)", () => {
  it("plays ten rounds, from one card to ten, and ends after the tenth", () => {
    for (const n of [3, 5, 7]) {
      const s = playOn(GAME, newState(n, seedOf(n)), 5_000)
      expect(GAME.isOver(s), `${n} players`).toBe(true)
      expect(s.sheet).toHaveLength(ROUNDS)
      expect(s.round).toBe(ROUNDS)
      expect(waiting(s)).toEqual([])
    }
  })

  it("moves the deal one seat clockwise each round", () => {
    let s = newState(4, seedOf(2))
    const first = s.dealer
    for (let round = 1; round <= 4; round++) {
      expect([s.round, s.dealer]).toEqual([round, (first + round - 1) % 4])
      s = playUntil(GAME, s, (st) => st.sheet.length === st.round, 500)
      expect(waiting(s)).toEqual([s.seats[(s.dealer + 1) % 4]])
      s = act(s, { type: "deal", playerId: waiting(s)[0]! })
    }
  })

  it("gives the game to the highest total and places the others by their totals", () => {
    const s = playOn(GAME, newState(4, seedOf(3)), 5_000)
    const totals = totalsOf(s)
    const r = results(s)!
    expect(r.players.map((p) => p.total)).toEqual([...totals].sort((a, b) => b - a))
    expect(r.winners).toEqual(s.seats.filter((_, seat) => totals[seat] === Math.max(...totals)))
    for (const p of r.players) expect(p.rank).toBe(1 + totals.filter((total) => total > p.total).length)
  })

  it("names the cards of a round by their faces, never twice", () => {
    const s = newState(6, seedOf(4))
    expect(new Set(names(s, [...s.hands.flat(), ...s.deck])).size).toBe(66)
  })
})
