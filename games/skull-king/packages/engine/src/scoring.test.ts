import { describe, expect, it } from "vitest"
import { cardType } from "./catalogue"
import { BONUS, ROUNDS, bidPoints, bonusOf, cardsFor, isCharacter, roleOf, roundPoints, scoredBonus } from "./scoring"

// Scoring (booklet, pp. 12–13). The booklet's own examples come first; the bonus of a card taken in a trick depends on the card that won it, given here as a role (who wins a trick is `trick.ts`).

describe("the bid points (p. 12)", () => {
  it("gives Calvin, who bids three and takes three tricks, 60 points (20 x 3)", () => {
    expect(bidPoints(3, 3, 5)).toBe(60)
  })

  it("takes 20 points from Angela, who bids two and takes four tricks (-10 x 2)", () => {
    expect(bidPoints(2, 4, 5)).toBe(-20)
  })

  it("costs 10 for each trick of difference, fewer as well as more", () => {
    expect(bidPoints(4, 1, 6)).toBe(-30)
    expect(bidPoints(1, 0, 1)).toBe(-10)
  })

  it("gives Kate, who bids zero in round 7 and takes none, 70 points (10 x 7)", () => {
    expect(bidPoints(0, 0, 7)).toBe(70)
  })

  it("takes 90 points from Johnny, who bids zero in round 9 and takes two tricks (-10 x 9): the cards dealt count, not the tricks", () => {
    expect(bidPoints(0, 2, 9)).toBe(-90)
    expect(bidPoints(0, 1, 9)).toBe(-90)
  })

  it("counts the cards dealt to each hand, eight in rounds 9 and 10 at eight players (pp. 5, 12)", () => {
    expect(bidPoints(0, 0, cardsFor(10, 8))).toBe(80)
    expect(bidPoints(0, 3, cardsFor(9, 8))).toBe(-80)
  })
})

describe("the bonus points (p. 13)", () => {
  const card = cardType
  it("gives 10 for each 14 of a standard suit and 20 for the 14 of Jolly Roger, whoever played it and whatever won the trick", () => {
    for (const winner of ["suited", "mermaid", "pirate", "skull-king"] as const) {
      expect(bonusOf(card("parrot-14"), "suited", winner)).toBe(10)
      expect(bonusOf(card("map-14"), "suited", winner)).toBe(10)
      expect(bonusOf(card("chest-14"), "suited", winner)).toBe(10)
      expect(bonusOf(card("jolly-roger-14"), "suited", winner)).toBe(20)
    }
    expect(bonusOf(card("jolly-roger-13"), "suited", "suited")).toBe(0)
  })

  it("gives 20 for each Mermaid taken by a Pirate, 30 for each Pirate taken by the Skull King, 40 for the Skull King taken by a Mermaid", () => {
    expect(bonusOf(card("mermaid-alyra"), "mermaid", "pirate")).toBe(BONUS.mermaidByPirate)
    expect(bonusOf(card("pirate-harry"), "pirate", "skull-king")).toBe(BONUS.pirateByKing)
    expect(bonusOf(card("skull-king"), "skull-king", "mermaid")).toBe(BONUS.kingByMermaid)
    expect([BONUS.mermaidByPirate, BONUS.pirateByKing, BONUS.kingByMermaid]).toEqual([20, 30, 40])
  })

  it("gives nothing for the other captures: a Pirate taken by a Mermaid, a Mermaid taken by the other, the card that won the trick", () => {
    expect(bonusOf(card("pirate-rosie"), "pirate", "mermaid")).toBe(0)
    expect(bonusOf(card("mermaid-sirena"), "mermaid", "mermaid")).toBe(0)
    expect(bonusOf(card("mermaid-sirena"), "mermaid", "skull-king")).toBe(0)
    expect(bonusOf(card("skull-king"), "skull-king", "skull-king")).toBe(0)
    expect(bonusOf(card("pirate-rosie"), "pirate", "pirate")).toBe(0)
    expect(bonusOf(card("escape"), "escape", "suited")).toBe(0)
  })

  it("counts the Tigress played as a Pirate as a Pirate (reading 5), and gives nothing for her played as an Escape (the FAQ)", () => {
    expect(bonusOf(card("tigress"), roleOf(card("tigress"), "pirate"), "skull-king")).toBe(30)
    expect(bonusOf(card("mermaid-alyra"), "mermaid", roleOf(card("tigress"), "pirate"))).toBe(20)
    expect(bonusOf(card("tigress"), roleOf(card("tigress"), "escape"), "skull-king")).toBe(0)
  })

  it("adds up to 50 for Morgan in the booklet's example: the yellow 14 (10) and the Skull King taken with a Mermaid (40), the Pirate earning nothing", () => {
    const trick = [card("chest-14"), card("pirate-rosie"), card("skull-king"), card("mermaid-alyra")]
    const roles = trick.map((type) => roleOf(type))
    expect(trick.reduce((sum, type, i) => sum + bonusOf(type, roles[i]!, "mermaid"), 0)).toBe(50)
  })

  it("scores the bonus only for a bid made exactly (p. 13: they are earned only if the player gets their bid)", () => {
    expect(scoredBonus(2, 2, 50)).toBe(50)
    expect(scoredBonus(2, 3, 50)).toBe(0)
    expect(roundPoints(2, 2, 6, 50)).toBe(90)
    expect(roundPoints(2, 1, 6, 50)).toBe(-10)
    expect(roundPoints(0, 0, 6, 0)).toBe(60)
  })
})

describe("the cards of a round (pp. 4–5)", () => {
  it("deals the number of the round to each hand, one to ten", () => {
    for (const hands of [3, 4, 5, 6, 7]) expect(Array.from({ length: ROUNDS }, (_, i) => cardsFor(i + 1, hands)), `${hands} hands`).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  it("deals eight cards at most at eight players, in rounds 9 and 10 (p. 5)", () => {
    expect(Array.from({ length: ROUNDS }, (_, i) => cardsFor(i + 1, 8))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 8, 8])
  })

  it("deals three hands of ten at most at two players, Graybeard's ghost's included (p. 15)", () => {
    expect(cardsFor(10, 3)).toBe(10)
  })

  it("deals an extra round after a tie with the cards of the tenth (reading 4)", () => {
    expect(cardsFor(11, 4)).toBe(10)
    expect(cardsFor(12, 8)).toBe(8)
  })

  it("refuses a round or a deal that cannot be", () => {
    expect(() => cardsFor(0, 4)).toThrow(RangeError)
    expect(() => cardsFor(3, 0)).toThrow(RangeError)
  })
})

describe("the role of a card in a trick (pp. 10–11)", () => {
  it("makes the Tigress what her player declares, an Escape when nothing is said (Graybeard's ghost's, p. 15)", () => {
    expect(roleOf(cardType("tigress"), "pirate")).toBe("pirate")
    expect(roleOf(cardType("tigress"), "escape")).toBe("escape")
    expect(roleOf(cardType("tigress"))).toBe("escape")
  })

  it("calls the Mermaids, the Pirates and the Skull King character cards, and no other (p. 11)", () => {
    expect((["escape", "suited", "mermaid", "pirate", "skull-king"] as const).filter(isCharacter)).toEqual(["mermaid", "pirate", "skull-king"])
    expect(roleOf(cardType("parrot-3"))).toBe("suited")
    expect(roleOf(cardType("escape"))).toBe("escape")
  })
})
