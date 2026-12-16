import { describe, expect, it } from "vitest"
import { allowedBets } from "./machine"
import { act, layout, refusal, said, viewOf, waiting } from "./test-utils"

// The bets (rules spec, Bets; p. 4): one player after the other from the dealer, public as made, from 0 to the tricks of the round; the last may not make the total equal the tricks; and what the missions
// No bet of 1, No bet of 0 (p. 14), No copy (p. 18) and One more card (p. 15) change.

const five = (dealer = 0) =>
  layout({
    dealer,
    hands: [
      ["n-1", "n-2", "n-3", "n-4", "n-5"],
      ["n-6", "n-7", "n-8", "n-9", "n-10"],
      ["n-11", "n-12", "n-13", "n-14", "n-15"],
      ["n-16", "n-17", "n-18", "n-19", "n-20"],
      ["n-21", "n-22", "n-23", "n-24", "n-25"],
    ],
  })

describe("the order of the bets", () => {
  it("starts with the dealer and goes clockwise (p. 4)", () => {
    let s = five(3)
    const order: string[] = []
    for (let i = 0; i < 5; i++) {
      const [who] = waiting(s)
      order.push(who!)
      s = act(s, { type: "bet", playerId: who!, amount: 0 })
    }
    expect(order).toEqual(["dee", "eve", "ann", "bob", "cid"])
    expect(s.stage).toBe("play")
  })

  it("refuses a bet out of turn", () => {
    expect(refusal(() => act(five(), { type: "bet", playerId: "bob", amount: 1 }))).toBe("NOT_YOUR_TURN")
  })

  it("shows each bet to everybody as it is made", () => {
    const s = act(five(), { type: "bet", playerId: "ann", amount: 2 })
    for (const viewer of ["bob", "cid", null]) expect(viewOf(s, viewer).players[0]!.bet).toBe(2)
    expect(said(five(), { type: "bet", playerId: "ann", amount: 2 }).events.map((entry) => entry.event)).toEqual([{ kind: "bet", by: "ann", amount: 2 }])
  })

  it("takes a whole number from 0 to the cards dealt", () => {
    expect(refusal(() => act(five(), { type: "bet", playerId: "ann", amount: 6 }))).toBe("INVALID_NUMBER")
    expect(refusal(() => act(five(), { type: "bet", playerId: "ann", amount: -1 }))).toBe("INVALID_NUMBER")
    expect(refusal(() => act(five(), { type: "bet", playerId: "ann", amount: 1.5 }))).toBe("INVALID_NUMBER")
    expect(act(five(), { type: "bet", playerId: "ann", amount: 5 }).bets[0]).toBe(5)
  })
})

describe("the last bet", () => {
  it("may not make the total equal to the cards dealt: 4 bet, the fifth may bet 0, 2, 3, 4 or 5 but not 1 (p. 4)", () => {
    let t = five()
    for (const [i, amount] of [1, 1, 2, 0].entries()) t = act(t, { type: "bet", playerId: t.seats[i]!, amount })
    expect(allowedBets(t, 4)).toEqual([0, 2, 3, 4, 5])
    expect(viewOf(t, "eve").me!.bets).toEqual([0, 2, 3, 4, 5])
    expect(viewOf(t, "ann").phase).toEqual({ kind: "bet", player: "eve", allowed: [0, 2, 3, 4, 5] })
    expect(refusal(() => act(t, { type: "bet", playerId: "eve", amount: 1 }))).toBe("BET_TOTAL")
    expect(act(t, { type: "bet", playerId: "eve", amount: 3 }).stage).toBe("play")
  })

  it("is free when the others already bet more than the tricks", () => {
    let s = five()
    for (const [i, amount] of [3, 3, 0, 0].entries()) s = act(s, { type: "bet", playerId: s.seats[i]!, amount })
    expect(allowedBets(s, 4)).toEqual([0, 1, 2, 3, 4, 5])
  })
})

describe("the missions of the bets", () => {
  it("No bet of 1: nobody bets 1 (p. 14)", () => {
    const s = layout({ ...noHands(3, 5), mission: "no-bet-1" })
    expect(refusal(() => act(s, { type: "bet", playerId: "ann", amount: 1 }))).toBe("BET_FORBIDDEN")
    expect(allowedBets(s, 0)).toEqual([0, 2, 3, 4, 5])
  })

  it("No bet of 0: nobody bets 0, and the last bet keeps the total rule (p. 14)", () => {
    let s = layout({ ...noHands(3, 4), mission: "no-bet-0" })
    expect(refusal(() => act(s, { type: "bet", playerId: "ann", amount: 0 }))).toBe("BET_FORBIDDEN")
    s = act(act(s, { type: "bet", playerId: "ann", amount: 1 }), { type: "bet", playerId: "bob", amount: 1 })
    expect(allowedBets(s, 2)).toEqual([1, 3, 4])
  })

  it("No copy: nobody bets what the player just before bet; the dealer, first, bets freely (p. 18)", () => {
    let s = layout({ ...noHands(3, 4), mission: "no-copy-4" })
    expect(allowedBets(s, 0)).toEqual([0, 1, 2, 3, 4])
    s = act(s, { type: "bet", playerId: "ann", amount: 2 })
    expect(refusal(() => act(s, { type: "bet", playerId: "bob", amount: 2 }))).toBe("BET_COPY")
    s = act(s, { type: "bet", playerId: "bob", amount: 0 })
    expect(allowedBets(s, 2)).toEqual([1, 3, 4])
  })

  it("One more card: the bets go from 0 to 3, and their total is not 3 (reading \"The bet rule with One more card\")", () => {
    let s = layout({ ...noHands(3, 2), mission: "one-more-2" })
    expect(allowedBets(s, 0)).toEqual([0, 1, 2, 3])
    s = act(act(s, { type: "bet", playerId: "ann", amount: 1 }), { type: "bet", playerId: "bob", amount: 1 })
    expect(allowedBets(s, 2)).toEqual([0, 2, 3])
  })
})

/** `n` players holding `deal` cards each, dealer seat 0. */
function noHands(n: number, deal: number) {
  return { hands: Array.from({ length: n }, (_, seat) => Array.from({ length: deal }, (_, i) => `n-${1 + seat * deal + i}` as const)) }
}
