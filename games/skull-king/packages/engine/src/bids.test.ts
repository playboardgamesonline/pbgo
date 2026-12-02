import { reorderKeys } from "@pbgo/engine-kit/testing"
import { viewLog } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { act, bidAll, layout, newState, refusal, said, viewOf, waiting } from "./test-utils"

// Bidding (booklet, p. 6): every player bids at once how many tricks they will take, and the bids are shown together. A bid is a whole number from 0 to the cards dealt (reading 3); a player may bid again
// until the last bid is in (reading 9).

describe("the bids (p. 6)", () => {
  it("waits for every player at once, and for those who have not bid yet, in seat order", () => {
    let s = newState(4)
    expect(waiting(s)).toEqual(["ann", "bob", "cid", "dee"])
    s = act(s, { type: "bid", playerId: "cid", amount: 1 })
    s = act(s, { type: "bid", playerId: "ann", amount: 0 })
    expect(waiting(s)).toEqual(["bob", "dee"])
  })

  it("reads who is waited for from the seats, whatever the order jsonb gives the bids back in", () => {
    const s = act(newState(4), { type: "bid", playerId: "bob", amount: 1 })
    expect(waiting(reorderKeys(s))).toEqual(waiting(s))
  })

  it("lets a player bid again until the last bid is in (reading 9)", () => {
    let s = newState(3)
    s = act(s, { type: "bid", playerId: "ann", amount: 1 })
    s = act(s, { type: "bid", playerId: "ann", amount: 0 })
    expect(s.bids.ann).toBe(0)
    expect(waiting(s)).toEqual(["bob", "cid"])
  })

  it("shows every bid at once, by seat, in the move of the last one, and the first trick then waits for its leader", () => {
    let s = newState(3, 11)
    s = act(s, { type: "bid", playerId: "bob", amount: 1 })
    s = act(s, { type: "bid", playerId: "cid", amount: 0 })
    const last = said(s, { type: "bid", playerId: "ann", amount: 1 })
    expect(last.events.at(-1)).toEqual({ event: { kind: "bids", bids: [1, 1, 0] } })
    const leader = last.state.seats[(last.state.dealer + 1) % 3]!
    expect(waiting(last.state)).toEqual([leader])
  })

  it("keeps the bids as they are for the round once they are shown: a bid is refused during the tricks", () => {
    const s = bidAll(newState(3))
    expect(refusal(() => act(s, { type: "bid", playerId: "ann", amount: 1 }))).toBe("INVALID_PHASE")
  })

  it("takes a whole number from 0 to the cards dealt to each hand (reading 3)", () => {
    const s = layout({ hands: [["parrot-1", "parrot-2", "parrot-3"], ["map-1", "map-2", "map-3"], ["chest-1", "chest-2", "chest-3"]] })
    for (const amount of [0, 1, 2, 3]) expect(act(s, { type: "bid", playerId: "ann", amount }).bids.ann).toBe(amount)
    for (const amount of [-1, 4, 1.5, "2", null, Number.NaN]) expect(refusal(() => act(s, { type: "bid", playerId: "ann", amount: amount as number })), String(amount)).toBe("INVALID_NUMBER")
    expect(refusal(() => act(s, { type: "bid", playerId: "ann" } as never))).toBe("INVALID_ACTION")
  })

  it("refuses a bid from somebody who is not at the table", () => {
    expect(refusal(() => act(newState(3), { type: "bid", playerId: "zed", amount: 0 }))).toBe("UNKNOWN_PLAYER")
  })
})

describe("the secret of a bid (p. 6: no player sees a bid before showing their own)", () => {
  it("tells the bidder their amount in the log, and the others only that they bid", () => {
    const { events } = said(newState(3), { type: "bid", playerId: "bob", amount: 1 })
    expect(viewLog(events, "bob")).toEqual([{ kind: "bid", by: "bob", amount: 1 }])
    expect(viewLog(events, "ann")).toEqual([{ kind: "bid", by: "bob" }])
    expect(viewLog(events, null)).toEqual([{ kind: "bid", by: "bob" }])
  })

  it("shows who has bid to everybody, and what only to the bidder, until the last bid is in", () => {
    let s = newState(3)
    s = act(s, { type: "bid", playerId: "bob", amount: 1 })
    s = act(s, { type: "bid", playerId: "cid", amount: 0 })
    for (const viewer of ["ann", "bob", "cid", null]) {
      const view = viewOf(s, viewer)
      expect(view.players.map((p) => p.hasBid)).toEqual([false, true, true])
      expect(view.players.map((p) => p.bid)).toEqual([null, null, null])
    }
    expect(viewOf(s, "bob").me?.bid).toBe(1)
    expect(viewOf(s, "cid").me?.bid).toBe(0)
    expect(viewOf(s, "ann").me?.bid).toBeNull()
    const shown = act(s, { type: "bid", playerId: "ann", amount: 1 })
    for (const viewer of ["ann", "cid", null]) expect(viewOf(shown, viewer).players.map((p) => p.bid)).toEqual([1, 1, 0])
  })
})
