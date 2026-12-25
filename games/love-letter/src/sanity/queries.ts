import { defineQuery } from "next-sanity"

/** What the board reads from the game's Sanity project: the ten characters (their face, their name and their card text), the back of the cards, and the words of the "Board" tab of `texts` (`WORD_FIELDS`). */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, "favorToken": favorTokenModel.asset->url },
  "texts": *[_id == "texts"][0]{ round, tokensToWin, start, out, shielded, roundWinner, pickCard, mustPlayCountess, chooseOther, chooseAny, nameCharacter, keepOne, putBack, play, guess, keep, deal, targetPlayer, eventRound, eventDraw, eventPlay, eventGuessHit, eventGuessMiss, eventLook, eventCompare, eventSwap, eventProtect, eventDiscard, eventDiscardSelf, eventOutGuard, eventOutBaron, eventOutPrincess, eventChancellor, eventBottom, eventFizzled, eventReveal, eventEnd, eventSpy, eventOver, outOfRound, momentGuess, momentLook, momentCompare, momentSwap, momentDiscard },
  "characters": *[_type == "character"]{ key, name, text, image }
}`)
