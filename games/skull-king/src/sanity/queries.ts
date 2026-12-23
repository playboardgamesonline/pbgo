import { defineQuery } from "next-sanity"

/**
 * What the board reads from the game's Sanity project: the back of the cards and the three pictures of the bid cards (the faces 0–4 and 5–9 and their back), the face of each of the 56 suited cards (by its suit and its number) and of each of the ten special
 * faces (by its key, with its name), the four suits (their names and their pictograms), and the words of the "Board" tab of `texts` (`WORD_FIELDS`). The advanced cards are not read: the engine does not play them.
 */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, bidCardLow, bidCardHigh, bidCardBack },
  "texts": *[_id == "texts"][0]{ start, roundNumber, extraRound, bidsShown, roundOf, bidPick, bidChange, playCard, followSuit, bidStatus, tricksStatus, roundPoints, tigressHint, asPirate, asEscape, bidNumber, playNamed, cardName, ghost, eventRound, eventBid, eventBidHidden, eventBids, eventPlay, eventTigressPirate, eventTigressEscape, eventGhostPlay, eventTrick, eventGhostTrick, eventScored, eventTie, eventOver },
  "suits": *[_type == "suit"]{ key, name, pictogram },
  "suited": *[_type == "suitedCard"]{ suit, number, image },
  "specials": *[_type == "specialCard"]{ key, name, effect, image }
}`)
