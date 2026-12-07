import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/**
 * A word of the board, one per language. The `title` names the placeholders that the board fills in: `{number}` (the mission, a value printed on a card), `{count}` (the attempt going on), `{color}` (the name of a color) and `{card}` (the name of a card).
 */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of The Crew's board: the mission and the attempt for the ticker, JARVIS's name and the commander's word on the plates, and the spoken names of the cards.
 * The names are `WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    word("missionStatus", "Ticker · the mission played and the attempt going on ({number}, {count})"),
    word("jarvis", "Plate · the name of JARVIS, the third member of a crew of two"),
    word("commander", "Status · the commander of the attempt, under their name"),
    word("cardName", "Spoken · a color card ({color}, {number})"),
    word("rocketName", "Spoken · a rocket card ({number})"),
    word("taskName", "Spoken · a task card ({card})"),
  ],
  [{ name: "board", title: "Board" }],
)
