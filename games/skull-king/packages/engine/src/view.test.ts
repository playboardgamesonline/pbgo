import { playOn, viewLog } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { act, bidAll, cardIn, layout, newState, playKey, said, seedOf, viewOf } from "./test-utils"
import type { State } from "./types"

// Who sees what (the rules spec, "Who sees what"): a player sees their own hand and nobody else's; the cards not dealt are seen by nobody; the trick going on is face up; a trick taken lies in the
// middle until the next one begins, then only how many tricks each player has is shown (readings 6 and 11); the score sheet is public.

const VIEWERS = ["ann", "bob", "cid", null, "stranger"] as const

/** The ids a viewer must never find in their view: the other hands and the cards not dealt. */
const hidden = (s: State, viewer: string | null) => [...s.seats.flatMap((id, seat) => (id === viewer ? [] : s.hands[seat]!)), ...s.deck, ...s.ghost]

function leaks(s: State, viewer: string | null): number[] {
  const json = JSON.stringify(viewOf(s, viewer))
  return hidden(s, viewer).filter((id) => json.includes(String(id)))
}

describe("the hands and the cards not dealt", () => {
  it("show a player their own hand as faces, and nobody any other hand or a card not dealt", () => {
    let s = bidAll(newState(3, seedOf(1)))
    for (let i = 0; i < 4; i++) {
      for (const viewer of VIEWERS) expect(leaks(s, viewer === "stranger" ? null : viewer), `${String(viewer)}, step ${i}`).toEqual([])
      s = playOn(GAME, s, 1)
    }
    const view = viewOf(s, "bob")
    expect(view.me?.hand.map((face) => face.id)).toEqual(s.hands[1])
    expect(view.players.map((p) => p.cards)).toEqual(s.hands.map((hand) => hand.length))
    expect(viewOf(s, null).me).toBeNull()
    expect(viewOf(s, "stranger").me).toBeNull()
  })

  it("gives every viewer the same table but `me`", () => {
    const s = bidAll(newState(4, seedOf(2)))
    const table = (viewer: string | null) => ({ ...viewOf(s, viewer), me: null })
    for (const viewer of ["bob", "cid", null]) expect(table(viewer)).toEqual(table("ann"))
  })

  it("reads the same once jsonb has reordered the keys of the state", () => {
    const s = act(newState(3, seedOf(3)), { type: "bid", playerId: "cid", amount: 0 })
    for (const viewer of VIEWERS) expect(viewOf(reorderKeys(s), viewer)).toEqual(viewOf(s, viewer))
  })
})

describe("the trick and the tricks taken (readings 6 and 11)", () => {
  const start = () =>
    layout({
      hands: [
        ["parrot-5", "map-2"],
        ["parrot-9", "chest-1"],
        ["parrot-1", "map-14"],
      ],
      bids: [1, 1, 0],
    })

  it("shows the trick going on face up, in the order played, and who plays next", () => {
    let s = start()
    s = playKey(s, "ann", "parrot-5")
    const view = viewOf(s, null)
    expect(view.trick.map((play) => [play.playerId, play.card.type])).toEqual([["ann", "parrot-5"]])
    expect(view.phase).toEqual({ kind: "play", player: "bob", led: "parrot" })
  })

  it("leaves the last trick in the middle with its winner until the first card of the next one, then shows only the counts", () => {
    let s = start()
    s = playKey(s, "ann", "parrot-5")
    s = playKey(s, "bob", "parrot-9")
    s = playKey(s, "cid", "parrot-1")
    const between = viewOf(s, "cid")
    expect(between.trick).toEqual([])
    expect(between.lastTrick?.winner).toBe("bob")
    expect(between.lastTrick?.plays.map((play) => play.card.type)).toEqual(["parrot-5", "parrot-9", "parrot-1"])
    expect(between.players.map((p) => p.tricks)).toEqual([0, 1, 0])
    s = playKey(s, "bob", "chest-1")
    const next = viewOf(s, "cid")
    expect(next.lastTrick).toBeNull()
    expect(JSON.stringify(next)).not.toContain('"parrot-9"')
    expect(next.players.map((p) => p.tricks)).toEqual([0, 1, 0])
  })

  it("keeps the round's last trick on the table between two rounds, until the deal", () => {
    let s = start()
    s = playKey(s, "ann", "parrot-5")
    s = playKey(s, "bob", "parrot-9")
    s = playKey(s, "cid", "parrot-1")
    s = playKey(s, "bob", "chest-1")
    s = playKey(s, "cid", "map-14")
    s = act(s, { type: "play", playerId: "ann", card: cardIn(s, "ann", "map-2") })
    expect(viewOf(s, null).phase).toEqual({ kind: "between", dealer: "ann", clock: false })
    expect(viewOf(s, null).lastTrick?.winner).toBe("bob")
    s = act(s, { type: "deal", playerId: "ann" })
    expect(viewOf(s, null).lastTrick).toBeNull()
  })

  it("offers the viewer the cards they may play on their turn, and none otherwise", () => {
    const s = start()
    expect(viewOf(s, "ann").me?.playable).toEqual(s.hands[0])
    expect(viewOf(s, "bob").me?.playable).toEqual([])
    expect(viewOf(newState(3), "ann").me?.playable).toEqual([])
  })
})

describe("the score sheet (p. 14)", () => {
  it("gives each round its cards, then by seat the bids, the tricks, the bid points, the bonus, the round points and the running totals", () => {
    const s = playOn(GAME, newState(3, seedOf(5)), 5_000)
    const { sheet, standings } = viewOf(s, null)
    expect(sheet.map((row) => row.cards)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    for (const row of sheet) {
      expect(row.points).toEqual(row.bidPoints.map((points, seat) => points + row.bonus[seat]!))
      expect(row.tricks.reduce((a, b) => a + b, 0)).toBe(row.cards)
    }
    expect(sheet.at(-1)?.totals).toEqual(standings.map((standing) => standing.score))
    expect(standings.map((standing) => standing.playerId)).toEqual(["ann", "bob", "cid"])
  })
})

describe("the log", () => {
  it("names every card played, face up, to everybody", () => {
    const s = bidAll(newState(3, seedOf(6)))
    const player = GAME.waitingFor!(s)[0]!
    const { events } = said(s, { type: "play", playerId: player, card: s.hands[s.seats.indexOf(player)]![0]! })
    for (const viewer of [...s.seats, null]) expect(viewLog(events, viewer)[0]).toMatchObject({ kind: "play", by: player })
  })
})
