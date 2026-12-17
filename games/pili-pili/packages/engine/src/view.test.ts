import { playOn } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { act, betAll, layout, newState, seedOf, viewOf } from "./test-utils"
import type { State } from "./types"

// Who sees what (rules spec, "Who sees what"): each hand is seen by its owner only, but where a mission says otherwise (Forehead, Cards face up, Three seconds, Blind); the cards set aside by nobody; the
// trick going on, the bets, the tricks won and the Pilis by everybody.

const VIEWERS = ["ann", "bob", "cid", null, "stranger"] as const

/** The ids of the other hands and of the cards set aside that a viewer finds in their view. */
function leaks(s: State, viewer: string | null): number[] {
  const json = JSON.stringify(viewOf(s, viewer))
  const hidden = [...s.seats.flatMap((id, seat) => (id === viewer ? [] : s.hands[seat]!)), ...s.deck]
  return hidden.filter((id) => json.includes(String(id)))
}

describe("the hands and the cards set aside", () => {
  it("show a player their own hand as faces, and nobody any other hand or a card set aside", () => {
    let s = betAll(newState(3, seedOf(1), { missions: "none" }), [0, 0, 1])
    for (let i = 0; i < 4; i++) {
      for (const viewer of VIEWERS) expect(leaks(s, viewer === "stranger" ? null : viewer), `${String(viewer)}, step ${i}`).toEqual([])
      s = playOn(GAME, s, 1)
    }
    const view = viewOf(s, "bob")
    expect(view.me?.hand.map((card) => card.id)).toEqual(s.hands[1])
    expect(view.me?.hand.every((card) => card.type !== null)).toBe(true)
    expect(view.players.map((p) => p.hand)).toEqual([null, null, null])
    expect(viewOf(s, null).me).toBeNull()
    expect(viewOf(s, "stranger").me).toBeNull()
  })

  it("gives every viewer the same table but `me`", () => {
    const s = betAll(newState(4, seedOf(2), { missions: "none" }), [0, 0, 0, 0])
    const table = (viewer: string | null) => ({ ...viewOf(s, viewer), me: null })
    for (const viewer of ["bob", "cid", null]) expect(table(viewer)).toEqual(table("ann"))
  })

  it("reads the same once jsonb has reordered the keys of the state", () => {
    const s = newState(3, seedOf(3))
    for (const viewer of VIEWERS) expect(viewOf(reorderKeys(s), viewer)).toEqual(viewOf(s, viewer))
  })

  it("carries the Pilis as standings, the same for every viewer", () => {
    const s = layout({ hands: [["n-1"], ["n-2"]], sheet: [{ mission: null, bets: [0, 0], tricks: [3, 0], pilis: [3, 0] }] })
    for (const viewer of VIEWERS)
      expect(viewOf(s, viewer).standings).toEqual([
        { playerId: "ann", score: 3 },
        { playerId: "bob", score: 0 },
      ])
  })
})

describe("the missions that show or hide a hand", () => {
  const hands = [["n-1", "n-2"], ["n-3", "n-4"], ["n-5", "n-6"]] as const
  const faces = (s: State, viewer: string | null) => viewOf(s, viewer).players.map((p) => p.hand?.map((card) => card.type) ?? null)
  const own = (s: State, viewer: string) => viewOf(s, viewer).me!.hand.map((card) => card.type)

  it("Forehead: while the bets are made, a player sees the others' hands and not their own; then their own only (p. 15, reading \"Forehead after the bets\")", () => {
    let s = layout({ mission: "forehead-2", hands: hands.map((hand) => [...hand]) })
    expect(own(s, "ann")).toEqual([null, null])
    expect(faces(s, "ann")).toEqual([null, ["n-3", "n-4"], ["n-5", "n-6"]])
    expect(faces(s, null)).toEqual([null, null, null])
    s = act(s, { type: "bet", playerId: "ann", amount: 0 })
    expect(own(s, "ann")).toEqual([null, null])
    s = betAll(layout({ mission: "forehead-2", hands: hands.map((hand) => [...hand]) }), [0, 0, 1])
    expect(own(s, "ann")).toEqual(["n-1", "n-2"])
    expect(faces(s, "ann")).toEqual([null, null, null])
  })

  it("Cards face up: every hand is shown to everybody once the bets are in (p. 15)", () => {
    let s = layout({ mission: "face-up-4", hands: hands.map((hand) => [...hand]) })
    expect(faces(s, "ann")).toEqual([null, null, null])
    s = betAll(s, [0, 0, 1])
    expect(faces(s, "ann")).toEqual([null, ["n-3", "n-4"], ["n-5", "n-6"]])
    expect(faces(s, null)).toEqual([["n-1", "n-2"], ["n-3", "n-4"], ["n-5", "n-6"]])
  })

  it("Three seconds: the hand is shown for the look, hidden while the bets are made, shown again for the tricks (reading \"Three seconds after the look\")", () => {
    let s = layout({ mission: "three-seconds-5", look: true, hands: hands.map((hand) => [...hand]) })
    expect(own(s, "bob")).toEqual(["n-3", "n-4"])
    s = act(s, { type: "bet", playerId: "ann", amount: 0 })
    expect(own(s, "bob")).toEqual([null, null])
    expect(viewOf(s, "bob").me!.hand.map((card) => card.id)).toEqual(s.hands[1])
    s = act(act(s, { type: "bet", playerId: "bob", amount: 0 }), { type: "bet", playerId: "cid", amount: 1 })
    expect(own(s, "bob")).toEqual(["n-3", "n-4"])
  })

  it("Blind: the hand is shown for the look, then hidden to the end of the round, played by its place (reading \"Playing blind\")", () => {
    let s = layout({ mission: "blind-3", look: true, hands: hands.map((hand) => [...hand]) })
    expect(own(s, "ann")).toEqual(["n-1", "n-2"])
    s = betAll(s, [0, 0, 1])
    expect(own(s, "ann")).toEqual([null, null])
    expect(viewOf(s, "ann").me!.playable).toEqual(s.hands[0])
    s = act(s, { type: "play", playerId: "ann", card: s.hands[0]![1]! })
    expect(viewOf(s, "bob").trick).toMatchObject([{ playerId: "ann", card: { type: "n-2" } }])
    expect(own(s, "ann")).toEqual([null])
  })
})
