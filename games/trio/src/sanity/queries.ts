import { defineQuery } from "next-sanity"

/** What the board reads from the game's Sanity project: the back of the cards (`game`), the words of the "Board" tab of `texts` (`WORD_FIELDS`) and the face of each of the twelve numbers (the `card` documents, keyed by their number). No mat: the table is bare. */
export const CATALOG_QUERY = defineQuery(`{
  "game": *[_id == "game"][0]{ cardBack },
  "texts": *[_id == "texts"][0]{ start, modeSimple, modeSpicy, pickFirst, pickSecond, pickThird, lowest, highest, revealPlace, revealLowest, revealHighest, revealOwnLowest, revealOwnHighest, eventStart, eventMiddle, eventLowest, eventHighest, eventOwnLowest, eventOwnHighest, eventMiss, eventTrio, eventEnd, goalTrios, goalConnected, goalSevens, momentLowest, momentHighest },
  "cards": *[_type == "card"]{ number, image }
}`)
