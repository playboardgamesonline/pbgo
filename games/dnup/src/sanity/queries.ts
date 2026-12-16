import { defineQuery } from "next-sanity"

/** What the board reads from the game's Sanity project: the face of each card, the back of the cards, the mat, the pictograms of the four actions, and the words of the "Board" tab of `texts` (`WORD_FIELDS`). */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, mat, actionPlay, actionAdd, actionTake, actionRotate },
  "texts": *[_id == "texts"][0]{
    play, add, take, rotate, deal, round, tokensToWin, roundsToWin, playArea, goal, prompt, card, addTo, takeFrom, tokens,
    eventRound, eventDiscard, eventPlay, eventAdd, eventTake, eventRotate, eventBack, eventBeaten, eventFirst, eventSecond, eventRoundWon, eventEnd, eventOver, momentAdd, momentTake
  },
  "cards": *[_type == "card"]{ key, image }
}`)
