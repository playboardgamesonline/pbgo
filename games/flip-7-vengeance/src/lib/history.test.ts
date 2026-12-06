import type { CardFace, VengeanceEvent } from "@flip-7-vengeance/engine"
import { describe, expect, it } from "vitest"
import { MISSING_CATALOG } from "./catalog"
import { actorsOf, type HistoryContext, sentenceOf } from "./history"

// The history of the ticker: what each event says, in the words of the catalog (Sanity's: here the English of the seed, written out), and who each is the doing of.
const words: HistoryContext["words"] = {
  ...MISSING_CATALOG.words,
  eventRound: "deals round {number}",
  eventDeal: "is dealt {card}",
  eventHit: "hits and turns over {card}",
  eventFlip: "flips {card}",
  eventMore: "takes just one more: {card}",
  eventStay: "stays at {points}",
  eventBust: "busts on {card}",
  eventPlay: "gives {card} to {target}",
  eventKeep: "keeps {card}",
  eventSteal: "steals {card} from {target}",
  eventSwap: "swaps {card} and {other} between {target} and {player}",
  eventRemove: "makes {target} discard {card}",
  eventUnlucky: "discards {card} because of {other}",
  eventDiscarded: "discards {card}",
  eventReshuffle: "shuffles the discard into a new deck",
  eventFlip7: "makes a Flip 7!",
  eventEnd: "ends the round",
  eventOver: "ends the game",
}
const context: HistoryContext = {
  words,
  names: { ...MISSING_CATALOG.names, steal: "Steal", "flip-four": "Flip Four", "unlucky-7": "Unlucky 7", zero: "The Zero", swap: "Swap" },
  nickname: (id) => ({ a: "Alex", s: "Sam", c: "Cleo" })[id] ?? "?",
}
const face = (type: string, id = 1): CardFace => ({ id, type })
const say = (event: VengeanceEvent) => sentenceOf(event, context)

describe("the sentence of an event", () => {
  it("says what a player did, with the card as it is written on it", () => {
    expect(say({ kind: "round", number: 3, dealer: "a" })).toBe("deals round 3")
    expect(say({ kind: "draw", by: "a", card: face("number-7"), how: "deal" })).toBe("is dealt 7")
    expect(say({ kind: "draw", by: "a", card: face("minus-4"), how: "hit" })).toBe("hits and turns over −4")
    expect(say({ kind: "draw", by: "a", card: face("divide-2"), how: "flip" })).toBe("flips ÷2")
    expect(say({ kind: "draw", by: "a", card: face("number-13"), how: "more" })).toBe("takes just one more: 13")
    expect(say({ kind: "bust", by: "a", card: face("number-12") })).toBe("busts on 12")
  })

  it("says a stay with what the line is worth, and banks nothing: the round is not over", () => {
    expect(say({ kind: "stay", by: "a", points: 21 })).toBe("stays at 21")
  })

  it("names a card named by words by its name in the language asked, The Zero and the Unlucky 7 as the Action cards", () => {
    expect(say({ kind: "draw", by: "a", card: face("zero"), how: "deal" })).toBe("is dealt The Zero")
    expect(say({ kind: "draw", by: "a", card: face("just-one-more"), how: "hit" })).toBe(`hits and turns over ${MISSING_CATALOG.names["just-one-more"]}`)
  })

  it("plays a card on its target, by their nickname, and keeps one its holder plays on themselves", () => {
    expect(say({ kind: "play", by: "a", target: "s", card: face("minus-6") })).toBe("gives −6 to Sam")
    expect(say({ kind: "play", by: "a", target: "a", card: face("flip-four") })).toBe("keeps Flip Four")
  })

  it("says a Steal, a Swap and a Discard with the cards and the players they reach", () => {
    expect(say({ kind: "steal", by: "a", from: "s", card: face("number-9") })).toBe("steals 9 from Sam")
    expect(say({ kind: "swap", by: "a", cards: [face("number-3", 1), face("minus-2", 2)], players: ["s", "c"] })).toBe("swaps 3 and −2 between Sam and Cleo")
    expect(say({ kind: "remove", by: "a", from: "s", card: face("number-5") })).toBe("makes Sam discard 5")
    // a Discard on the holder's own line is a card they discard
    expect(say({ kind: "remove", by: "a", from: "a", card: face("number-5") })).toBe("discards 5")
  })

  it("says what the Unlucky 7 sent to the discard pile, and the cards that went there with no effect, one after the other", () => {
    expect(say({ kind: "unlucky", by: "a", cards: [face("number-3", 1), face("minus-4", 2)] })).toBe("discards 3, −4 because of Unlucky 7")
    expect(say({ kind: "discarded", by: "a", cards: [face("steal", 1), face("minus-8", 2)] })).toBe("discards Steal, −8")
  })

  it("says what the table did and the end of a round or of the game, in a few words", () => {
    expect(say({ kind: "reshuffle" })).toBe("shuffles the discard into a new deck")
    expect(say({ kind: "flip7", by: "a" })).toBe("makes a Flip 7!")
    expect(say({ kind: "end", scores: [10, 0, 5] })).toBe("ends the round")
    expect(say({ kind: "over", winners: ["a"] })).toBe("ends the game")
  })

  it("reads [missing: <word>] when Sanity has no word for it, instead of hiding the gap", () => {
    const bare: HistoryContext = { ...context, words: MISSING_CATALOG.words }
    expect(sentenceOf({ kind: "stay", by: "a", points: 3 }, bare)).toBe("[missing: eventStay]")
    expect(sentenceOf({ kind: "end", scores: [] }, bare)).toBe("[missing: eventEnd]")
  })
})

describe("who an event is the doing of", () => {
  it("is the Dealer for a round, and who made it, or whose line it is, for the others", () => {
    const events: VengeanceEvent[] = [
      { kind: "round", number: 1, dealer: "a" },
      { kind: "draw", by: "s", card: face("number-3"), how: "deal" },
      { kind: "draw", by: "a", card: face("number-4"), how: "deal" },
      { kind: "swap", by: "a", cards: [face("number-4", 2), face("number-3", 3)], players: ["a", "s"] },
      { kind: "bust", by: "s", card: face("number-4", 2) },
      { kind: "stay", by: "a", points: 3 },
    ]
    expect(actorsOf(events)).toEqual(["a", "s", "a", "a", "s", "a"])
  })

  it("goes to the player whose move set it off for what the table does by itself", () => {
    const events: VengeanceEvent[] = [
      { kind: "draw", by: "s", card: face("number-3"), how: "hit" },
      { kind: "reshuffle" },
      { kind: "stay", by: "a", points: 9 },
      { kind: "end", scores: [9, 3] },
      { kind: "over", winners: ["a"] },
    ]
    expect(actorsOf(events)).toEqual(["s", "s", "a", "a", "a"])
  })

  it("is nobody for an event no player set off, when there is no event before it", () => {
    expect(actorsOf([{ kind: "reshuffle" }])).toEqual([null])
    expect(actorsOf([])).toEqual([])
  })
})
