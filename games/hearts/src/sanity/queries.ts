/** What the board reads from the game's Sanity project: the back of the cards, the face of each of the 52 cards (by its suit and its rank) and the words of the Board tab of `texts` (`WORD_FIELDS`). */
export const CATALOG_QUERY = `{
  "game": *[_id == "game"][0]{ cardBack, tableMotif },
  "texts": *[_id == "texts"][0]{ start, toPoints, roundNumber, passLeft, passRight, passAcross, passHold, passPick, passChange, passTo, hasPassed, playCard, followSuit, playHere, playNamed, cardName, jack, queen, king, ace, clubs, diamonds, spades, hearts, roundPoints, heartsBroken, moonShot, eventRound, eventPassed, eventPlay, eventHearts, eventTrick, eventMoon, eventScored },
  "cards": *[_type == "card"]{ suit, rank, image }
}`
