import { type Card, FULL_DECK, type Suit } from "@hearts/engine"
import { missing } from "@pbgo/core/lib/missing"
import { fill, type Vocabulary, WORD_FIELDS } from "./words"

/** The ids of the 52 cards, the engine's (`spades-12`) */
export type CardId = string

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in, so what is
 * missing stays in sight.
 */
export type ClientCatalog = {
  /** The face of each card, by the engine's id: the `image` of its `card` document, `null` while it has none. The face prints the rank and the suit, so the board draws nothing over it */
  faces: Record<CardId, string | null>
  /** The back of the 52 cards: `cardBack` of the `game` document */
  backUrl: string | null
  /** The motif of the table, `tableMotif` of the `game` document: the queen of spades held in a ring of hearts, and between two queens a spade in a smaller ring, cut from the faces of the cards. `null` while it has none, and the table is bare */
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

const COURT: Record<number, "jack" | "queen" | "king" | "ace"> = { 11: "jack", 12: "queen", 13: "king", 14: "ace" }

/** The name of a suit in the language of the words */
export const suitName = (words: Vocabulary, suit: Suit) => words[suit]

/** The spoken name of a card, "Queen of spades", in the language of the words */
export function cardName(words: Vocabulary, card: Pick<Card, "suit" | "rank">): string {
  const court = COURT[card.rank]
  return fill(words.cardName, { rank: court ? words[court] : String(card.rank), suit: words[card.suit] })
}
