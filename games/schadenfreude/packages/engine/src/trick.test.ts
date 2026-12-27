import { describe, expect, it } from "vitest"
import type { CardId } from "./catalogue"
import { collect, ledOf, playable, shareOf, winnerIndex } from "./trick"

const winner = (...cards: CardId[]) => cards[winnerIndex(cards)]

describe("the lead suit", () => {
  it("is that of the first card, or of the first one after the Jesters", () => {
    expect(ledOf([])).toBeNull()
    expect(ledOf(["axe:4", "helm:7"])).toBe("axe")
    expect(ledOf(["jester:10"])).toBeNull()
    expect(ledOf(["jester:10", "jester:0", "helm:7", "axe:1"])).toBe("helm")
  })
})

describe("the cards that may be played", () => {
  const hand: CardId[] = ["axe:4", "helm:7", "jester:0", "axe:-3"]
  it("are those of the lead suit and the Jesters, for a hand that holds the suit", () => expect(playable(hand, "axe")).toEqual(["axe:4", "axe:-3", "jester:0"].sort((a, b) => hand.indexOf(a as CardId) - hand.indexOf(b as CardId))))
  it("are all of them for a hand without the suit: a Jester is never forced", () => expect(playable(hand, "potion")).toEqual(hand))
  it("are all of them for the leader, and after a Jester alone", () => expect(playable(hand, null)).toEqual(hand))
})

describe("who takes the trick", () => {
  it("is the second highest card of the lead suit", () => expect(winner("axe:4", "axe:7", "axe:9", "helm:3")).toBe("axe:7"))
  it("is a low card rather than a card of another suit", () => expect(winner("axe:7", "axe:1", "axe:-3", "helm:8")).toBe("axe:1"))
  it("is the only card that followed, whatever it is", () => expect(winner("axe:-3", "helm:8", "potion:9")).toBe("axe:-3"))
  it("is the 9 under the 10", () => expect(winner("axe:9", "jester:10", "axe:8")).toBe("axe:9"))
  it("can be the 0: second when one card alone is above it", () => {
    expect(winner("axe:5", "jester:0", "helm:8")).toBe("jester:0")
    expect(winner("axe:5", "jester:0", "axe:2")).toBe("axe:2")
    expect(winner("axe:-1", "jester:0", "helm:8")).toBe("axe:-1")
  })
  it("is never the 10: whoever plays it always has a card behind it", () => {
    expect(winner("jester:10", "axe:-3", "helm:9")).toBe("axe:-3")
    expect(winner("jester:10", "jester:0", "axe:5")).toBe("axe:5")
    expect(winner("jester:10", "jester:0", "axe:-2")).toBe("jester:0")
  })
})

describe("what is collected", () => {
  it("is the winning card and the cards that did not follow; the rest of the lead suit and the Jesters are discarded", () => {
    expect(shareOf(["axe:4", "axe:7", "axe:9", "helm:3"])).toEqual({ winner: 1, kept: ["axe:7", "helm:3"], discarded: ["axe:4", "axe:9"] })
    expect(shareOf(["axe:4", "potion:-2", "jester:10", "helm:3"])).toEqual({ winner: 0, kept: ["axe:4", "potion:-2", "helm:3"], discarded: ["jester:10"] })
  })
  it("takes away the card of the same value that lies in the pile", () => {
    expect(collect(["helm:7", "dagger:3"], ["dagger:7", "helm:1", "potion:9"])).toEqual({ pile: ["dagger:3", "helm:1", "potion:9"], cancelled: ["helm:7", "dagger:7"] })
  })
  it("takes away two of the same value collected at once, and leaves one of three", () => {
    expect(collect([], ["axe:5", "helm:5"]).pile).toEqual([])
    expect(collect(["dagger:5"], ["axe:5", "helm:5"])).toEqual({ pile: ["helm:5"], cancelled: ["dagger:5", "axe:5"] })
  })
  it("tells a 3 from a -3", () => expect(collect(["dagger:3"], ["axe:-3"]).cancelled).toEqual([]))
})
