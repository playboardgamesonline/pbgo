import { describe, expect, it } from "vitest"
import { playableOf, winnerOf } from "./machine"
import { act, betAll, cardIn, layout, playKey, refusal, viewOf, waiting } from "./test-utils"
import type { CardKey } from "./catalogue"
import type { MissionKey } from "./missions"

// The tricks (rules spec, Tricks; p. 5): the dealer leads the first, the highest value wins and its player leads the next; the Joker's value is chosen as it is played; and Reversed (p. 17) and Highest or
// lowest (p. 19), with the readings on the Joker.

/** The winner of a trick played by seats 0, 1, 2… in this order, by index. */
function winner(cards: readonly (readonly [CardKey, number?])[], mission: MissionKey | null = null): number {
  const s = layout({ hands: cards.map(() => []), mission, bets: cards.map(() => 0) })
  const trick = cards.map(([key, value], seat) => {
    const card = s.ids[key === "joker" ? 55 : Number(key.slice(2)) - 1]!
    return value === undefined ? { seat, card } : { seat, card, value }
  })
  return winnerOf(s, trick).seat
}

describe("who wins a trick", () => {
  it("is the highest number; the colour plays no role (p. 5)", () => {
    expect(winner([["n-12"], ["n-40"], ["n-3"]])).toBe(1)
    expect(winner([["n-55"], ["n-54"]])).toBe(0)
  })

  it("is the Joker at the value its player gave it (p. 5)", () => {
    expect(winner([["n-12"], ["joker", 56], ["n-55"]])).toBe(1)
    expect(winner([["n-12"], ["joker", 0], ["n-3"]])).toBe(0)
  })

  it("is the numbered card on a tie with the Joker, whichever came first (reading \"A Joker that equals a numbered card\")", () => {
    expect(winner([["joker", 40], ["n-40"]])).toBe(1)
    expect(winner([["n-40"], ["joker", 40]])).toBe(0)
  })

  it("is the lowest with Reversed, the Joker reversed too: 0 the strongest (p. 17, reading \"The Joker under Reversed\")", () => {
    expect(winner([["n-12"], ["n-40"], ["n-3"]], "reversed-6")).toBe(2)
    expect(winner([["n-1"], ["joker", 0]], "reversed-6")).toBe(1)
    expect(winner([["joker", 1], ["n-1"]], "reversed-6")).toBe(1)
  })
})

describe("the turns of the tricks", () => {
  const start = () =>
    betAll(
      layout({
        dealer: 1,
        hands: [
          ["n-10", "n-50"],
          ["n-20", "n-30"],
          ["n-5", "joker"],
        ],
      }),
      [0, 0, 1],
    )

  it("starts with the dealer, then clockwise; the winner leads the next trick (p. 5)", () => {
    let s = start()
    expect(waiting(s)).toEqual(["bob"])
    expect(refusal(() => playKey(s, "cid", "n-5"))).toBe("NOT_YOUR_TURN")
    s = playKey(playKey(s, "bob", "n-20"), "cid", "n-5")
    expect(waiting(s)).toEqual(["ann"])
    s = playKey(s, "ann", "n-50")
    expect(s.taken).toHaveLength(1)
    expect(waiting(s)).toEqual(["ann"])
    expect(viewOf(s, null).lastTrick?.winner).toBe("ann")
    expect(viewOf(s, null).leader).toBe("ann")
  })

  it("plays the Joker with a value from 0 to 56, and no other card with one", () => {
    let s = playKey(start(), "bob", "n-20")
    const joker = cardIn(s, "cid", "joker")
    expect(refusal(() => act(s, { type: "play", playerId: "cid", card: joker }))).toBe("INVALID_ACTION")
    expect(refusal(() => act(s, { type: "play", playerId: "cid", card: joker, value: 57 }))).toBe("INVALID_NUMBER")
    s = act(s, { type: "play", playerId: "cid", card: joker, value: 33 })
    expect(s.trick.at(-1)).toEqual({ seat: 2, card: joker, value: 33 })
    expect(viewOf(s, "ann").trick.at(-1)).toMatchObject({ playerId: "cid", card: { type: "joker" }, value: 33 })
    s = playKey(s, "ann", "n-10", 12)
    expect(s.taken[0]!.at(-1)).toEqual({ seat: 0, card: expect.any(Number) })
  })

  it("refuses a card that is not in the hand, and a card that is not a number", () => {
    const s = start()
    expect(refusal(() => act(s, { type: "play", playerId: "bob", card: cardIn(s, "ann", "n-10") }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => act(s, { type: "play", playerId: "bob", card: "n-20" as unknown as number }))).toBe("INVALID_ACTION")
  })
})

describe("Highest or lowest (p. 19)", () => {
  const s = betAll(
    layout({
      mission: "high-low-5",
      hands: [
        ["n-10", "n-20", "n-30", "n-40", "joker"],
        ["n-1", "n-2", "n-3", "n-4", "n-5"],
      ],
    }),
    [1, 3],
  )

  it("lets a player play the highest or the lowest numbered card of their hand, or the Joker (reading \"The Joker under Highest or lowest\")", () => {
    expect(new Set(playableOf(s, 0))).toEqual(new Set([cardIn(s, "ann", "n-10"), cardIn(s, "ann", "n-40"), cardIn(s, "ann", "joker")]))
    expect(refusal(() => playKey(s, "ann", "n-20"))).toBe("HIGHEST_OR_LOWEST")
    expect(viewOf(s, "ann").me!.playable).toHaveLength(3)
  })

  it("lets the last numbered card be played, with the Joker", () => {
    const t = layout({ mission: "high-low-5", hands: [["n-9", "joker"], ["n-1", "n-2"]], bets: [1, 0] })
    expect(playableOf(t, 0)).toHaveLength(2)
  })
})
