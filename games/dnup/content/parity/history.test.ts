import type { CardKey, DnupEvent, Face } from "@dnup/engine"
import { describe, expect, it } from "vitest"
import { BOARD_WORDS } from "../data/texts.ts"
import { actorsOf, sentenceOf } from "../../src/lib/history.ts"
import type { Vocabulary } from "../../src/lib/words.ts"

/** The words of the board in English, as the seed writes them: what the history reads once the seed is in Sanity */
const words = Object.fromEntries(BOARD_WORDS.map((word) => [word.key, word.en])) as Vocabulary
const nick: Record<string, string> = { a: "Ada", b: "Ben", c: "Cleo" }
const nickname = (id: string) => nick[id] ?? id
const say = (event: DnupEvent, twoPlayers = false) => sentenceOf(event, { words, nickname, twoPlayers })
const face = (id: number, type: CardKey, turned = false): Face => {
  const [top, bottom] = type.split("-").map(Number) as [number, number]
  return { id, type, turned, value: turned ? bottom : top }
}

describe("the sentences of the history", () => {
  it("say what a player did, without who, in the rulebook's words, with the values of the cards of a set as they lay", () => {
    expect(say({ kind: "round", number: 2, first: "a" })).toBe("begins round 2")
    expect(say({ kind: "discard", by: "a", area: 0, cards: [face(1, "2-4"), face(2, "4-6", true)] })).toBe("discards a set · 2 6")
    expect(say({ kind: "play", by: "a", area: 0, cards: [face(1, "5-7"), face(2, "5-8")] })).toBe("plays a set of cards · 5 5")
    expect(say({ kind: "add", by: "a", target: "b", area: 0, card: face(3, "3-9") })).toBe("adds 1 card to a set in front of Ben · 3")
    expect(say({ kind: "take", by: "a", target: "c", area: 1, cards: [face(4, "2-5"), face(5, "2-9")] })).toBe("takes the set of cards in front of Cleo · 2 2")
    expect(say({ kind: "rotate", by: "a" })).toBe("rotates all the cards in their hand")
  })

  it("tell a set beaten off the table, back into its player's hand or to the pile, and the ends of a round and of the game", () => {
    expect(say({ kind: "beaten", owner: "b", area: 0, cards: [face(1, "3-4")], to: "hand" })).toBe("Ben returns all of the cards from their set to their hand · 3")
    expect(say({ kind: "beaten", owner: "b", area: 0, cards: [face(1, "3-4")], to: "discard" })).toBe("the cards of Ben are simply discarded · 3")
    expect(say({ kind: "finish", by: "a", place: 1, won: 2 })).toBe("wins 2 letter tokens")
    expect(say({ kind: "finish", by: "a", place: 2, won: 1 })).toBe("wins 1 letter token")
    expect(say({ kind: "finish", by: "a", place: 1, won: 1 }, true)).toBe("wins the round")
    expect(say({ kind: "end", round: 1, finishers: ["a", "b"] })).toBe("the round ends")
    expect(say({ kind: "over", winners: ["a"] })).toBe("wins the game")
  })

  it("never name a card that went into a hand: a set taken is told as it lay, never by its new ids", () => {
    expect(say({ kind: "take", by: "a", target: "b", area: 0, cards: [face(4, "2-5")], fresh: [99] })).not.toContain("99")
  })
})

describe("who each line of the log is the doing of", () => {
  it("gives a round to the holder of the star card, a set beaten and the end of a round to the move that set them off, and the game to its winner", () => {
    const events: DnupEvent[] = [
      { kind: "round", number: 1, first: "b" },
      { kind: "play", by: "b", area: 0, cards: [face(1, "5-7")] },
      { kind: "beaten", owner: "c", area: 0, cards: [face(2, "3-4")], to: "hand" },
      { kind: "discard", by: "c", area: 0, cards: [] },
      { kind: "play", by: "c", area: 0, cards: [face(3, "1-6")] },
      { kind: "finish", by: "c", place: 1, won: 2 },
      { kind: "end", round: 1, finishers: ["c", "a"] },
      { kind: "over", winners: ["a"] },
    ]
    expect(actorsOf(events)).toEqual(["b", "b", "b", "c", "c", "c", "c", "a"])
  })
})
