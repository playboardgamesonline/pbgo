import { describe, expect, it } from "vitest"
import { CATALOGUE, type CardKey, cardType } from "./catalogue"
import { canLeadWhole, isSet, legalPlays, playRefusal, readingOrder, setValue } from "./sets"

// Sets and their value (rulebook, p. 1): one card, or several of one number or of one colour; their value is the highest number their numbers make as digits.

/** A card by a short name: `r3` is the red 3, `k9` the black 9 (k for black, as b is blue). */
const LETTERS: Record<string, string> = { k: "black", b: "blue", g: "green", o: "orange", p: "pink", r: "red" }
const c = (short: string): CardKey => `card-${LETTERS[short[0]!]}-${short.slice(1)}` as CardKey
const cards = (shorts: string): CardKey[] => shorts.split(" ").filter(Boolean).map(c)

describe("a set (p. 1)", () => {
  it("is one card", () => {
    for (const key of CATALOGUE) expect(isSet([key]), key).toBe(true)
  })

  it("is several cards of one number, whatever their colours", () => {
    expect(isSet(cards("r5 b5"))).toBe(true)
    expect(isSet(cards("r5 b5 g5 k5 o5 p5"))).toBe(true)
  })

  it("is several cards of one colour, whatever their numbers", () => {
    expect(isSet(cards("r2 r8"))).toBe(true)
    expect(isSet(cards("g1 g2 g3 g4 g5 g6 g7 g8 g9"))).toBe(true)
  })

  it("is not several cards of different numbers and different colours, nor no card at all", () => {
    expect(isSet(cards("r2 b8"))).toBe(false)
    expect(isSet(cards("r5 b5 b6"))).toBe(false)
    expect(isSet(cards("r2 r8 b8"))).toBe(false)
    expect(isSet([])).toBe(false)
  })
})

describe("the value of a set (p. 1)", () => {
  it("is the number of a single card", () => {
    for (const key of CATALOGUE) expect(setValue([key]), key).toBe(cardType(key).number)
  })

  it("is the highest number the numbers make as digits: a 2 and an 8 of one colour are 82, not 28", () => {
    expect(setValue(cards("r2 r8"))).toBe(82)
    expect(setValue(cards("r8 r2"))).toBe(82)
  })

  it("is 942 for a 2, a 4 and a 9 of one colour, the rulebook's drawn example", () => {
    expect(setValue(cards("b2 b4 b9"))).toBe(942)
    expect(setValue(cards("b9 b2 b4"))).toBe(942)
  })

  it("is 555 for three 5s", () => {
    expect(setValue(cards("r5 g5 k5"))).toBe(555)
  })

  it("is 0 for no card, the empty middle", () => {
    expect(setValue([])).toBe(0)
  })

  it("makes any set of more cards worth more, since no card is a 0: any three beat any two", () => {
    expect(setValue(cards("r1 r2 r3"))).toBeGreaterThan(setValue(cards("k9 b9")))
    expect(setValue(cards("o1 o2"))).toBeGreaterThan(setValue(cards("p9")))
    expect(setValue(cards("g1 g2 g3 g4 g5 g6 g7 g8 g9"))).toBe(987654321)
  })

  it("reads the cards highest number first, the colours in their order for one number", () => {
    expect(readingOrder(cards("r2 r9 r4"))).toEqual(cards("r9 r4 r2"))
    expect(readingOrder(cards("r5 k5 g5"))).toEqual(cards("k5 g5 r5"))
  })
})

describe("what may be played (p. 1)", () => {
  const hand = cards("r2 r8 b8 g8 k1 o9")

  it("starts a round with one card: any card of the hand", () => {
    for (const key of hand) expect(playRefusal(hand, [key], []), key).toBeNull()
  })

  it("starts a round with several cards only when they are the whole hand, all of one number or all of one colour", () => {
    expect(playRefusal(hand, cards("b8 g8"), [])).toBe("LEAD_ONE_CARD")
    expect(playRefusal(hand, hand, [])).toBe("LEAD_ONE_CARD")
    const oneColor = cards("r2 r8 r5")
    expect(playRefusal(oneColor, oneColor, [])).toBeNull()
    const oneNumber = cards("r8 b8 g8")
    expect(playRefusal(oneNumber, oneNumber, [])).toBeNull()
    expect(playRefusal(oneNumber, cards("r8 b8"), [])).toBe("LEAD_ONE_CARD")
  })

  it("on a set of two cards, takes a set of two or three, never one or four (the rulebook's example)", () => {
    const middle = cards("p2 p3")
    const rich = cards("r9 b9 g9 k9 o4")
    expect(playRefusal(rich, cards("r9 b9"), middle)).toBeNull()
    expect(playRefusal(rich, cards("r9 b9 g9"), middle)).toBeNull()
    expect(playRefusal(rich, cards("r9"), middle)).toBe("WRONG_COUNT")
    expect(playRefusal(rich, cards("r9 b9 g9 k9"), middle)).toBe("WRONG_COUNT")
  })

  it("takes several cards of one number or of one colour whatever the set in the middle is: a pair on two of a colour, a run of a colour on a pair", () => {
    expect(playRefusal(hand, cards("b8 g8"), cards("p2 p3"))).toBeNull()
    expect(playRefusal(hand, cards("r2 r8"), cards("k3 o3"))).toBeNull()
  })

  it("refuses several cards that are neither of one number nor of one colour", () => {
    expect(playRefusal(hand, cards("r2 b8"), cards("p2 p3"))).toBe("NOT_A_SET")
  })

  it("takes a value strictly higher: on a 3, a single card is a 4 or more", () => {
    const middle = cards("k3")
    expect(playRefusal(cards("r4 b3 g2"), cards("r4"), middle)).toBeNull()
    expect(playRefusal(cards("r4 b3 g2"), cards("b3"), middle)).toBe("TOO_LOW")
    expect(playRefusal(cards("r4 b3 g2"), cards("g2"), middle)).toBe("TOO_LOW")
  })

  it("on 82, takes a pair worth 83 or more, and any set of three", () => {
    const middle = cards("r2 r8")
    expect(playRefusal(cards("b3 b8"), cards("b3 b8"), middle)).toBeNull()
    expect(playRefusal(cards("g2 g8"), cards("g2 g8"), middle)).toBe("TOO_LOW")
    expect(playRefusal(cards("g1 g2 g3"), cards("g1 g2 g3"), middle)).toBeNull()
    expect(playRefusal(cards("k7 o7"), cards("k7 o7"), middle)).toBe("TOO_LOW")
  })

  it("checks the count, then the shape, then the value, in the order of the rulebook", () => {
    expect(playRefusal(hand, cards("r2 b8 g8 k1"), cards("p2 p3"))).toBe("WRONG_COUNT")
    expect(playRefusal(hand, cards("r2 k1"), cards("p8 p9"))).toBe("NOT_A_SET")
  })

  it("lets a hand be led whole when it is of one number or one colour and more than one card", () => {
    expect(canLeadWhole(cards("r2 r8 r5"))).toBe(true)
    expect(canLeadWhole(cards("r8 b8"))).toBe(true)
    expect(canLeadWhole(cards("r8"))).toBe(false)
    expect(canLeadWhole(cards("r8 b2"))).toBe(false)
  })
})

describe("the plays of a hand", () => {
  /** Every subset of `hand`, checked against the three restrictions written again here: the count, the shape and the value. */
  function byHand(hand: CardKey[], middle: CardKey[]): string[] {
    const found: string[] = []
    for (let mask = 1; mask < 2 ** hand.length; mask++) {
      const chosen = hand.filter((_, i) => mask & (1 << i))
      const numbers = chosen.map((key) => cardType(key).number)
      const colors = chosen.map((key) => cardType(key).color)
      const shape = chosen.length === 1 || new Set(numbers).size === 1 || new Set(colors).size === 1
      const value = Number(numbers.sort((a, b) => b - a).join(""))
      const middleValue = middle.length ? Number(middle.map((key) => cardType(key).number).sort((a, b) => b - a).join("")) : 0
      const count = middle.length === 0 ? chosen.length === 1 || (chosen.length === hand.length && shape) : chosen.length === middle.length || chosen.length === middle.length + 1
      if (count && shape && value > middleValue) found.push(chosen.join(" "))
    }
    return found.sort()
  }
  const asText = (hand: CardKey[], middle: CardKey[]) =>
    legalPlays(hand, middle)
      .map((indexes) => indexes.map((index) => hand[index]).join(" "))
      .sort()

  it("are every set the rules allow, no more and no fewer, on a lead and on sets of one to three cards", () => {
    const hands = [cards("r2 r8 b8 g8 k1 o9 p8 r5 r9"), cards("k1 k2 k3 k4 k5 k6 k7 k8 k9"), cards("r5 b5 g5 o5 p5 k5 r6 b6 g7"), cards("r1"), cards("o3 p3")]
    const middles = [[], cards("k3"), cards("b9"), cards("p2 p3"), cards("r2 r8"), cards("g9 o9"), cards("o1 o2 o3"), cards("p7 p8 p9")]
    for (const hand of hands) for (const middle of middles) {
      const engineHand = hand.filter((key) => !middle.includes(key))
      expect(asText(engineHand, middle), `${engineHand.join(" ")} on ${middle.join(" ")}`).toEqual(byHand(engineHand, middle))
    }
  })

  it("list each card alone on a lead, and the whole hand last when it may be led at once", () => {
    const hand = cards("r2 r8 r5")
    expect(legalPlays(hand, [])).toEqual([[0], [1], [2], [0, 1, 2]])
    expect(legalPlays(cards("r2 b8"), [])).toEqual([[0], [1]])
  })

  it("are none when nothing beats the middle", () => {
    expect(legalPlays(cards("r1 b2 g3"), cards("k9"))).toEqual([])
    expect(legalPlays(cards("r1 b2 g3"), cards("o1 o2 o3"))).toEqual([])
  })

  it("come in the same order every time", () => {
    const hand = cards("r2 r8 b8 g8 k1 o9 p8 r5 r9")
    expect(legalPlays(hand, cards("k3"))).toEqual(legalPlays([...hand], cards("k3")))
  })
})
