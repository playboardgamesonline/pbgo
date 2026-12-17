import { defineQuery } from "next-sanity"

/** What the board reads from the game's Sanity project: the face of each of the 54 cards and of the card of each expansion with its name (keyed by the id of its document, which is the key of the engine), the back of the cards and the mat, the names of the six colours, and the words of the "Board" tab of `texts` (`WORD_FIELDS`). */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack, mat },
  "texts": *[_id == "texts"][0]{ start, dealNumber, target, colorsOut, passed, dealPoints, dealEnded, pickLead, pickLeadWhole, leadWhole, playLead, pickFollow, cannotPlay, wrongCount, tooLow, takeOne, takeChoose, playLast, pass, cardName, pickCard, takeBack, playHere, eventOut, eventDeal, eventLead, eventPlay, eventPlayLast, eventPass, eventCleared, eventEnd, eventOver },
  "colors": *[_type == "color"]{ key, name },
  "cards": *[_type == "card"]{ "key": _id, image },
  "specials": *[_type == "specialCard"]{ "key": _id, name, image }
}`)
