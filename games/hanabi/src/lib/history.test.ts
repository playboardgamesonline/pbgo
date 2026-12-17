import type { HanabiEvent } from "@hanabi/engine"
import { describe, expect, it } from "vitest"
import { MISSING_CATALOG } from "./catalog"
import { actorsOf, type HistoryContext, sentenceOf } from "./history"
import { WORD_FIELDS } from "./words"

// The words are the keys themselves here, with their placeholders, so that a sentence says which word it used and how it was filled
const words = Object.fromEntries(WORD_FIELDS.map((field) => [field, `${field}{target}{told}{count}{card}{color}{score}{rating}{tile}`])) as HistoryContext["words"]
const suits = Object.fromEntries(Object.entries(MISSING_CATALOG.suits).map(([key, suit]) => [key, { ...suit, name: key.toUpperCase() }])) as HistoryContext["suits"]
const ratings = Object.fromEntries(Object.keys(MISSING_CATALOG.ratings).map((key) => [key, { label: `<${key}>`, line: "" }])) as HistoryContext["ratings"]
const context: HistoryContext = { words, suits, ratings, nickname: (id) => id.toUpperCase() }
const card = (id: number, type: string) => ({ id, type }) as never

describe("the sentences of the history", () => {
  it("say every event in the game's words, filled with the names of the players, of the colours and of the cards", () => {
    expect(sentenceOf({ kind: "start", first: "ana" }, context)).toMatch(/^eventStart/)
    expect(sentenceOf({ kind: "clue", by: "ana", to: "ben", cards: [1, 2], color: "red" }, context)).toBe("eventClueBENRED2{card}{color}{score}{rating}{tile}")
    expect(sentenceOf({ kind: "clue", by: "ana", to: "ben", cards: [], value: 5 }, context)).toBe("eventClueNoneBEN5{count}{card}{color}{score}{rating}{tile}")
    expect(sentenceOf({ kind: "discard", by: "ana", card: card(1, "blue-4") }, context)).toContain("BLUE 4")
    expect(sentenceOf({ kind: "play", by: "ana", card: card(1, "green-1") }, context)).toMatch(/^eventPlay.*GREEN 1/)
    expect(sentenceOf({ kind: "mistake", by: "ana", card: card(1, "white-3"), mistakes: 1 }, context)).toMatch(/^eventMistake.*WHITE 3/)
    expect(sentenceOf({ kind: "complete", color: "yellow", bonus: false }, context)).toMatch(/^eventComplete.*YELLOW/)
    expect(sentenceOf({ kind: "complete", color: "yellow", bonus: true }, context)).toMatch(/· eventBonus/)
    expect(sentenceOf({ kind: "draw", by: "ana", card: 4 }, context)).toMatch(/^eventDraw/)
    expect(sentenceOf({ kind: "lastRound", by: "ana" }, context)).toMatch(/^eventLastRound/)
    expect(sentenceOf({ kind: "tile", by: "ana", tile: "repair", clue: true, repaired: true, lost: false }, { ...context, tiles: { ...MISSING_CATALOG.tiles, repair: { name: "REPAIR", icon: null } } })).toMatch(/^eventTile.*REPAIR/)
    expect(sentenceOf({ kind: "tile", by: "ana", tile: "recycle", clue: false, repaired: false, lost: true }, context)).toMatch(/^eventTileLost/)
    expect(sentenceOf({ kind: "recycle", by: "ana", card: card(2, "red-2") }, context)).toMatch(/^eventRecycle.*RED 2/)
    expect(sentenceOf({ kind: "replay", by: "ana", card: card(3, "black-5") }, context)).toMatch(/^eventReplay.*BLACK 5/)
  })

  it("end the game with how it ended, and for a game won its score and the name of its rating", () => {
    expect(sentenceOf({ kind: "end", ending: "mistakes", score: 0, rating: null }, context)).toMatch(/^endMistakes/)
    expect(sentenceOf({ kind: "end", ending: "fireworks", score: 25, rating: "legendary" }, context)).toMatch(/^endFireworks.* · eventScore.*25<legendary>/)
    expect(sentenceOf({ kind: "end", ending: "lastRound", score: 17, rating: "excellent" }, context)).toMatch(/^endLastRound.*17<excellent>/)
  })
})

describe("whose line of the history an event is", () => {
  it("is the player it names, and for an event that names nobody, the player of the move it ended", () => {
    const events: HanabiEvent[] = [
      { kind: "start", first: "cy" },
      { kind: "play", by: "cy", card: card(1, "red-5") },
      { kind: "complete", color: "red", bonus: true },
      { kind: "draw", by: "cy", card: 7 },
      { kind: "clue", by: "ana", to: "cy", cards: [7], value: 2 },
      { kind: "end", ending: "lastRound", score: 12, rating: "honorable" },
    ]
    expect(actorsOf(events)).toEqual(["cy", "cy", "cy", "cy", "ana", "ana"])
  })
})
