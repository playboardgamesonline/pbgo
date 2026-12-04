import { describe, expect, it } from "vitest"
import { type CardKey, cardType } from "./catalogue"
import type { Declaration } from "./scoring"
import { type Played, leadOf, winnerIndex } from "./trick"
import { modelWinner } from "./test-utils"

// Who wins a trick (booklet, pp. 8–11) and its lead suit (pp. 4, 11), as pure functions of the cards played in order. The booklet's examples come first; every case is checked against the small model of
// the booklet in `test-utils.ts` too.

const card = (key: CardKey, as?: Declaration): Played => (as === undefined ? { type: cardType(key) } : { type: cardType(key), as })
const trick = (...cards: (CardKey | [CardKey, Declaration])[]): Played[] => cards.map((c) => (typeof c === "string" ? card(c) : card(c[0], c[1])))
const names = (...cards: (CardKey | [CardKey, Declaration])[]) => cards.map((c) => (typeof c === "string" ? { key: c } : { key: c[0], as: c[1] }))

/** The index of the winner, by the engine and by the model, which must agree. */
function wins(...cards: (CardKey | [CardKey, Declaration])[]): number {
  const engine = winnerIndex(trick(...cards))
  expect(modelWinner(names(...cards)), "the model of the booklet").toBe(engine)
  return engine
}

describe("suited cards (pp. 8–9)", () => {
  it("gives the trick to the highest card of the lead suit: Samuel's green 7, Bonny's green 12, Henry's green 8, Bonny wins", () => {
    expect(wins("parrot-7", "parrot-12", "parrot-8")).toBe(1)
  })

  it("never lets a card of another standard suit win: Scarlet's yellow 12, Thomas's yellow 5, Jack's purple 14, Scarlet wins", () => {
    expect(wins("chest-12", "chest-5", "map-14")).toBe(0)
  })

  it("lets the trump beat every standard card: Scarlet's yellow 12, William's yellow 5, Jack's black 2, Jack wins", () => {
    expect(wins("chest-12", "chest-5", "jolly-roger-2")).toBe(2)
  })

  it("gives a trick of black cards to the highest, and black over a green 14 (p. 4)", () => {
    expect(wins("jolly-roger-3", "jolly-roger-11", "jolly-roger-7")).toBe(1)
    expect(wins("parrot-14", "jolly-roger-1")).toBe(1)
  })
})

describe("special cards (pp. 10–11)", () => {
  it("ranks a Pirate over every suited card, the trump included, and the first Pirate over the others", () => {
    expect(wins("jolly-roger-14", "pirate-rosie")).toBe(1)
    expect(wins("parrot-3", "pirate-bendt", "pirate-rosie")).toBe(1)
  })

  it("ranks the Skull King over every suited card and every Pirate, the Tigress played as one included", () => {
    expect(wins("pirate-harry", "skull-king", "jolly-roger-14")).toBe(1)
    expect(wins(["tigress", "pirate"], "skull-king")).toBe(1)
  })

  it("ranks a Mermaid over the suited cards and the Skull King, under the Pirates, and the first Mermaid over the other", () => {
    expect(wins("jolly-roger-14", "mermaid-alyra")).toBe(1)
    expect(wins("skull-king", "mermaid-sirena")).toBe(1)
    expect(wins("mermaid-alyra", "pirate-juanita")).toBe(1)
    expect(wins("mermaid-sirena", "mermaid-alyra")).toBe(0)
  })

  it("gives a trick with a Pirate, the Skull King and a Mermaid to the Mermaid, whatever the order of play (the note of p. 10)", () => {
    expect(wins("pirate-rosie", "skull-king", "mermaid-alyra")).toBe(2)
    expect(wins("mermaid-alyra", "pirate-rosie", "skull-king")).toBe(0)
    expect(wins("skull-king", "mermaid-alyra", "pirate-rosie")).toBe(1)
    expect(wins("pirate-rosie", "mermaid-sirena", "skull-king", "mermaid-alyra")).toBe(1)
  })

  it("gives Morgan the trick of Lawrence's yellow 14, Charlotte's Pirate, Anne's Skull King and her Mermaid (p. 13)", () => {
    expect(wins("chest-14", "pirate-rosie", "skull-king", "mermaid-alyra")).toBe(3)
  })

  it("lets an Escape lose to every card, and gives a trick of escapes to the first one played (p. 11)", () => {
    expect(wins("escape", "parrot-1")).toBe(1)
    expect(wins("escape", "escape", "escape")).toBe(0)
    expect(wins("escape", ["tigress", "escape"], "escape")).toBe(0)
  })

  it("plays the Tigress as her player declares: a Pirate ranked with the Pirates, or an Escape (p. 10)", () => {
    expect(wins(["tigress", "pirate"], "pirate-rosie")).toBe(0)
    expect(wins("pirate-rosie", ["tigress", "pirate"])).toBe(0)
    expect(wins(["tigress", "pirate"], "mermaid-alyra")).toBe(0)
    expect(wins(["tigress", "escape"], "parrot-2")).toBe(1)
    expect(wins(["tigress", "pirate"], "mermaid-alyra", "skull-king")).toBe(1)
  })
})

describe("the lead suit (pp. 4, 11)", () => {
  it("is the suit of a suited card that leads", () => {
    expect(leadOf(trick("map-3"))).toBe("map")
    expect(leadOf(trick("jolly-roger-9", "parrot-14"))).toBe("jolly-roger")
  })

  it("is set by the next card after an escape lead, and so on", () => {
    expect(leadOf(trick("escape"))).toBeNull()
    expect(leadOf(trick("escape", "chest-4"))).toBe("chest")
    expect(leadOf(trick(["tigress", "escape"], "escape", "parrot-9", "map-2"))).toBe("parrot")
  })

  it("is none when a character card leads: the players may play any card (p. 11)", () => {
    expect(leadOf(trick("pirate-rosie", "parrot-5"))).toBeNull()
    expect(leadOf(trick("skull-king", "map-14"))).toBeNull()
    expect(leadOf(trick("mermaid-alyra", "chest-1"))).toBeNull()
    expect(leadOf(trick(["tigress", "pirate"], "jolly-roger-2"))).toBeNull()
  })

  it("is none when a character card comes first after escapes (reading 2)", () => {
    expect(leadOf(trick("escape", "pirate-harry", "parrot-5"))).toBeNull()
    expect(leadOf(trick("escape", "escape", "mermaid-sirena", "map-7"))).toBeNull()
  })

  it("decides the winner of a trick led by an escape: the card that set the suit, unless a higher one of it or a trump comes", () => {
    expect(wins("escape", "map-3", "map-9", "parrot-14")).toBe(2)
    expect(wins("escape", "map-3", "jolly-roger-1")).toBe(2)
    expect(wins("escape", "map-3", "parrot-14")).toBe(1)
  })
})
