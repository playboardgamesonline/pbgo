import { defineQuery } from "next-sanity"

/** What the board reads from the game's Sanity project: the pictures of the cards, of their back and of the two stickers, the name of each card named by words (the Special Number cards and the Action cards), and the words of the "Board" tab of `texts` (`WORD_FIELDS`). */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, bust, bonus },
  "texts": *[_id == "texts"][0]{
    hit, stay, targetPlayer, targetCard, promptMustHit, promptSteal, promptSwap, promptSwapSecond, promptDiscard, stealCard, swapCard, discardCard,
    round, firstTo, busted, stayed, start, flip7,
    eventRound, eventDeal, eventHit, eventFlip, eventMore, eventStay, eventBust, eventPlay, eventKeep, eventSteal, eventSwap, eventRemove, eventUnlucky,
    eventDiscarded, eventReshuffle, eventFlip7, eventEnd, eventOver, momentPlay, momentSteal, momentSwap, momentRemove
  },
  "numbers": *[_type == "numberCard"]{ key, image, imageEn },
  "specials": *[_type == "specialCard"]{ key, name, effect, image, imageEn },
  "actions": *[_type == "actionCard"]{ key, name, effect, image, imageEn },
  "modifiers": *[_type == "modifierCard"]{ key, image, imageEn }
}`)
