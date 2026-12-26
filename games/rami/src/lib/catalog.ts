import { type Card, FULL_DECK } from "@rami/engine"
import { missing } from "@pbgo/core/lib/missing"
import { fill, type Vocabulary, WORD_FIELDS } from "./words"

/** The faces of the cards, by the picture they wear (`hearts-12`, `joker-red`): the two decks share the 54 pictures */
export type FaceId = string

/** Every face of the decks, once */
export const FACES: readonly FaceId[] = [...new Set(FULL_DECK.map((card) => card.face))]

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in, so what is
 * missing stays in sight.
 */
export type ClientCatalog = {
  /** The picture of each face: the `image` of its `card` document, the jokers' of the `game` document, `null` while it has none. The face prints the rank and the suit, so the board draws nothing over it */
  faces: Record<FaceId, string | null>
  /** The back of the 108 cards: `cardBack` of the `game` document */
  backUrl: string | null
  /** The motif of the table, `tableMotif` of the `game` document: runs of card corners in sequence, a suit a row, with the joker's four pips where a card is missing, cut from the faces of the cards. `null` while it has none, and the table is bare */
  motifUrl: string | null
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: Object.fromEntries(FACES.map((face) => [face, null])),
  backUrl: null,
  motifUrl: null,
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}

const COURT: Record<number, "jack" | "queen" | "king" | "ace"> = { 11: "jack", 12: "queen", 13: "king", 14: "ace" }

/** The spoken name of a card, "Queen of spades" or "Joker", in the language of the words */
export function cardName(words: Vocabulary, card: Pick<Card, "suit" | "rank">): string {
  if (card.suit === null || card.rank === null) return words.joker
  const court = COURT[card.rank]
  return fill(words.cardName, { rank: court ? words[court] : String(card.rank), suit: words[card.suit] })
}
