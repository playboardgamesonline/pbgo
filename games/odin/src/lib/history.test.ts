import type { Face, OdinEvent } from "@odin/engine"
import { describe, expect, it } from "vitest"
import { MISSING_CATALOG } from "./catalog"
import { actorsOf, sentenceOf } from "./history"
import type { Vocabulary } from "./words"

// The sentence of each event of the log, for the history of the ticker, in the game's words: here the seed's English, so that a sentence reads as it will. A sentence says what the player did and leaves out who, since the ticker heads each turn with the name.

const words: Vocabulary = {
  ...MISSING_CATALOG.words,
  cardName: "{color} {number}",
  eventOut: "Two colours out: {colors}",
  eventDeal: "Deals hand {number}",
  eventLead: "Leads {cards} ({value})",
  eventPlay: "Plays {cards} ({value}) on {over}, takes back {card}",
  eventPlayLast: "Plays {cards} ({value}) on {over} and empties their hand",
  eventPass: "Passes",
  eventCleared: "All passed: {player} starts the next round",
  eventEnd: "Ends the hand: {scores}",
  eventOver: "Game won by {winners}",
}
const colors = { black: "Black", blue: "Blue", green: "Green", orange: "Orange", pink: "Pink", red: "Red" }
const names: Record<string, string> = { ana: "Ana", ben: "Ben", cleo: "Cleo" }
const specials = { "card-thor": "Thor’s Hammer", "card-goat": "Grumpy Goat" }
const context = { words, colors, specials, nickname: (id: string) => names[id] ?? id, seats: ["ana", "ben", "cleo"] }
const face = (id: number, type: string): Face => ({ id, type: type as Face["type"] })

describe("the sentences of the history", () => {
  it("say every event in the game's words, the cards by their colour and their number", () => {
    const say = (event: OdinEvent) => sentenceOf(event, context)
    expect(say({ kind: "out", colors: ["red", "pink"] })).toBe("Two colours out: Red, Pink")
    expect(say({ kind: "lead", by: "ana", cards: [face(4, "card-goat")], value: 0 })).toBe("Leads Grumpy Goat (0)")
    expect(say({ kind: "play", by: "ana", cards: [face(5, "card-thor")], value: 10, over: 99, picked: "card-red-9" })).toBe("Plays Thor’s Hammer (10) on 99, takes back Red 9")
    expect(say({ kind: "deal", number: 2, starter: "ben", aside: 9 })).toBe("Deals hand 2")
    expect(say({ kind: "lead", by: "ana", cards: [face(1, "card-red-8")], value: 8 })).toBe("Leads Red 8 (8)")
    expect(say({ kind: "play", by: "ben", cards: [face(2, "card-blue-9"), face(3, "card-blue-3")], value: 93, over: 82, picked: "card-red-2" })).toBe("Plays Blue 9, Blue 3 (93) on 82, takes back Red 2")
    expect(say({ kind: "play", by: "ben", cards: [face(2, "card-blue-9")], value: 9, over: 8, picked: null })).toBe("Plays Blue 9 (9) on 8 and empties their hand")
    expect(say({ kind: "pass", by: "cleo" })).toBe("Passes")
    expect(say({ kind: "cleared", next: "ana" })).toBe("All passed: Ana starts the next round")
    expect(say({ kind: "end", by: "ben", scores: [3, 0, 5] })).toBe("Ends the hand: Ana +3, Cleo +5")
    expect(say({ kind: "over", winners: ["ben", "cleo"] })).toBe("Game won by Ben, Cleo")
  })

  it("reads [missing: <key>] for a word Sanity does not have, never a word of the code", () => {
    expect(sentenceOf({ kind: "pass", by: "ana" }, { ...context, words: MISSING_CATALOG.words })).toBe("[missing: eventPass]")
  })
})

describe("who each event is the doing of", () => {
  it("is the player who dealt, led, played, passed or ended the hand, and for what the table does by itself the one whose move set it off", () => {
    const events: OdinEvent[] = [
      { kind: "out", colors: ["red", "pink"] },
      { kind: "deal", number: 1, starter: "ana", aside: 18 },
      { kind: "lead", by: "ana", cards: [face(1, "card-red-8")], value: 8 },
      { kind: "pass", by: "ben" },
      { kind: "cleared", next: "ana" },
      { kind: "lead", by: "ana", cards: [face(2, "card-red-9")], value: 9 },
      { kind: "end", by: "ana", scores: [0, 4] },
      { kind: "over", winners: ["ana"] },
    ]
    expect(actorsOf(events)).toEqual([null, "ana", "ana", "ben", "ben", "ana", "ana", "ana"])
  })
})
