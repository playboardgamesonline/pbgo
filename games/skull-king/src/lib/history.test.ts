import type { Face, SkullKingEvent } from "@skull-king/engine"
import { describe, expect, it } from "vitest"
import { MISSING_CATALOG } from "./catalog"
import { actorsOf, nameOf, sentenceOf, signed } from "./history"
import { type Vocabulary, WORD_FIELDS } from "./words"

// The history of the ticker: one sentence for each event of the log, in the words of the Board tab of `texts`, and who each is the doing of.

const words = { ...Object.fromEntries(WORD_FIELDS.map((field) => [field, field])), cardName: "{suit} {number}", ghost: "Graybeard’s ghost" } as Vocabulary
const context = {
  words: {
    ...words,
    eventRound: "Deals round {number}: {count} cards each",
    eventBid: "Bids {count}",
    eventBidHidden: "Has bid",
    eventBids: "Bids shown: {bids}",
    eventPlay: "Plays {card}",
    eventTigressPirate: "Plays {card} as a Pirate",
    eventTigressEscape: "Plays {card} as an Escape",
    eventGhostPlay: "{player} turns over {card}",
    eventTrick: "Wins the trick with {card}",
    eventGhostTrick: "{player} wins the trick with {card}",
    eventScored: "Round {number} scored: {scores}",
    eventTie: "Tied for the lead ({players}): one more round",
    eventOver: "Game won by {winners}",
  },
  suits: { ...MISSING_CATALOG.suits, parrot: { name: "Parrot", pictogram: null }, "jolly-roger": { name: "Jolly Roger", pictogram: null } },
  specials: { ...MISSING_CATALOG.specials, tigress: "Tigress", "skull-king": "Skull King" },
  nickname: (id: string) => ({ ana: "Ana", ben: "Ben" })[id] ?? id,
  seats: ["ana", "ben"],
}
const face = (id: number, type: string): Face => ({ id, type: type as Face["type"] })

describe("the sentence of an event", () => {
  it("names a suited card by its suit and its number, and a special card by its own name", () => {
    expect(nameOf(face(1, "parrot-7"), context)).toBe("Parrot 7")
    expect(nameOf(face(2, "skull-king"), context)).toBe("Skull King")
  })

  it("says each event in the game's words", () => {
    const cases: [SkullKingEvent, string][] = [
      [{ kind: "round", number: 3, dealer: "ana", leader: "ben", cards: 3 }, "Deals round 3: 3 cards each"],
      [{ kind: "bid", by: "ana", amount: 2 }, "Bids 2"],
      [{ kind: "bid", by: "ben" }, "Has bid"],
      [{ kind: "bids", bids: [2, 0] }, "Bids shown: Ana 2, Ben 0"],
      [{ kind: "play", by: "ana", card: face(1, "jolly-roger-14") }, "Plays Jolly Roger 14"],
      [{ kind: "play", by: "ana", card: face(2, "tigress"), as: "pirate" }, "Plays Tigress as a Pirate"],
      [{ kind: "play", by: "ben", card: face(2, "tigress"), as: "escape" }, "Plays Tigress as an Escape"],
      [{ kind: "play", by: null, card: face(3, "parrot-2") }, "Graybeard’s ghost turns over Parrot 2"],
      [{ kind: "trick", winner: "ben", card: face(4, "skull-king") }, "Wins the trick with Skull King"],
      [{ kind: "trick", winner: null, card: face(3, "parrot-2") }, "Graybeard’s ghost wins the trick with Parrot 2"],
      [{ kind: "scored", round: 3, cards: 3, bids: [2, 0], tricks: [2, 1], bonus: [10, 0], points: [50, -30] }, "Round 3 scored: Ana +50, Ben −30"],
      [{ kind: "tie", players: ["ana", "ben"] }, "Tied for the lead (Ana, Ben): one more round"],
      [{ kind: "over", winners: ["ben"] }, "Game won by Ben"],
    ]
    for (const [event, sentence] of cases) expect(sentenceOf(event, context), event.kind).toBe(sentence)
  })

  it("writes points with their sign, as a score sheet does", () => {
    expect([signed(40), signed(-10), signed(0)]).toEqual(["+40", "−10", "0"])
  })
})

describe("who each event is the doing of", () => {
  it("is the dealer, the bidder, the player of a card and the winner of a trick; what the table or the ghost does goes to the one whose move set it off", () => {
    const events: SkullKingEvent[] = [
      { kind: "round", number: 1, dealer: "ana", leader: "ben", cards: 1 },
      { kind: "bid", by: "ben" },
      { kind: "bid", by: "ana" },
      { kind: "bids", bids: [1, 0] },
      { kind: "play", by: "ben", card: face(1, "parrot-7") },
      { kind: "play", by: null, card: face(2, "parrot-9") },
      { kind: "play", by: "ana", card: face(3, "parrot-2") },
      { kind: "trick", winner: null, card: face(2, "parrot-9") },
      { kind: "scored", round: 1, cards: 1, bids: [1, 0], tricks: [0, 0], bonus: [0, 0], points: [-10, 10] },
    ]
    expect(actorsOf(events)).toEqual(["ana", "ben", "ana", "ana", "ben", "ben", "ana", "ana", "ana"])
  })
})
