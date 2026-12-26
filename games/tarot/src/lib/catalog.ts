import { type Card, type Contract, FULL_DECK, type Suit } from "@tarot/engine"
import { missing } from "@pbgo/core/lib/missing"
import { fill, type Vocabulary, WORD_FIELDS } from "./words"

/** The ids of the 78 cards, the engine's (`spades-12`, `trump-21`, `excuse`) */
export type CardId = string

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in, so what is
 * missing stays in sight.
 */
export type ClientCatalog = {
  /** The face of each card, by the engine's id: the `image` of its `card` document, `null` while it has none. The face prints the rank and the suit, so the board draws nothing over it */
  faces: Record<CardId, string | null>
  /** The back of the 78 cards: `cardBack` of the `game` document */
  backUrl: string | null
  /** The motif of the table, `tableMotif` of the `game` document: a king in a medallion with the four suits the taker may call round him, cut from the faces of the cards. `null` while it has none, and the table is bare */
  motifUrl: string | null
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: Object.fromEntries(FULL_DECK.map((card) => [card.id, null])),
  backUrl: null,
  motifUrl: null,
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}

const COURT: Record<number, "ace" | "jack" | "knight" | "queen" | "king"> = { 1: "ace", 11: "jack", 12: "knight", 13: "queen", 14: "king" }

/** The name of a suit to follow in the language of the words: a suit, or the trumps */
export const suitName = (words: Vocabulary, suit: Suit | "trump") => (suit === "trump" ? words.trumps : words[suit])

/** The name of a contract in the language of the words */
export const contractName = (words: Vocabulary, contract: Contract) => words[contract]

/** The spoken name of a card, "Queen of spades", "Trump 21", "Excuse", in the language of the words */
export function cardName(words: Vocabulary, card: Pick<Card, "suit" | "rank">): string {
  if (card.suit === "excuse") return words.excuse
  if (card.suit === "trump") return fill(words.trumpName, { number: card.rank })
  const court = COURT[card.rank]
  return fill(words.cardName, { rank: court ? words[court] : String(card.rank), suit: words[card.suit] })
}

/** The spoken name of a card by its id (`hearts-14`), for the called king */
export function cardNameOf(words: Vocabulary, id: string): string {
  const card = FULL_DECK.find((each) => each.id === id)
  return card ? cardName(words, card) : id
}
