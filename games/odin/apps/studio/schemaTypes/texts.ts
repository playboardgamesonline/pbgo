import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/** A word of the board, one per language. The `title` names the placeholders that the board fills in: `{number}` (the hand), `{count}` (the points that end the game), `{points}` (the points of a hand) and `{colors}` (the names of colours). */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of Odin's board: the announcement that is the game's own, the hand and the points that end the game for the ticker, the colours out at two
 * players and the status of a player on their plate. The names are `WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    word("start", "Announcement · the game starts"),
    word("dealNumber", "Ticker and announcement · the hand going on ({number})"),
    word("target", "Ticker · the points that end the game ({count})"),
    word("colorsOut", "Ticker · the colours out of the game at two players ({colors})"),
    word("passed", "Status · passed since the set in the middle was placed"),
    word("dealPoints", "Status · the points of the hand that ended ({points})"),
    word("dealEnded", "Status · emptied their hand, which ended the hand"),
  ],
  [{ name: "board", title: "Board" }],
)
