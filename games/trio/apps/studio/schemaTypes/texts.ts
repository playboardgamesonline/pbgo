import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/** A word of the board, one per language. The `title` names the placeholders that the board fills in: `{number}` (the number of a card, or the place of a card of the middle, counted from 1) and `{player}` (the name of a player). */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of Trio's board: the announcement that is the game's own, the mode of the table and its goal for the ticker, what the ticker says to do, the words
 * over the two ends of a hand, what a screen reader says of a card that can be revealed, one sentence for each event of the log for the history, and the three goals a winner reaches. The names are `WORD_FIELDS` of `src/lib/words.ts`, which
 * `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    word("start", "Announcement · the game starts"),
    word("modeSimple", "Ticker · the Simple mode and its goal"),
    word("modeSpicy", "Ticker · the Spicy mode and its goal"),
    word("pickFirst", "Ticker · reveal the first card of the turn"),
    word("pickSecond", "Ticker · one card is on show: find another of its number ({number})"),
    word("pickThird", "Ticker · two cards are on show: find the third of their number ({number})"),
    word("lowest", "Label · the lowest end of a hand"),
    word("highest", "Label · the highest end of a hand"),
    word("revealPlace", "A card of the middle, spoken ({number})"),
    word("revealLowest", "The lowest card of a player's hand, spoken ({player})"),
    word("revealHighest", "The highest card of a player's hand, spoken ({player})"),
    word("revealOwnLowest", "The lowest card of the viewer's own hand, spoken"),
    word("revealOwnHighest", "The highest card of the viewer's own hand, spoken"),
    word("eventStart", "History · the first player of the game"),
    word("eventMiddle", "History · a card of the middle is revealed"),
    word("eventLowest", "History · a player's lowest card is revealed ({player})"),
    word("eventHighest", "History · a player's highest card is revealed ({player})"),
    word("eventOwnLowest", "History · the player reveals their own lowest card"),
    word("eventOwnHighest", "History · the player reveals their own highest card"),
    word("eventMiss", "History · two different numbers: the cards go back"),
    word("eventTrio", "History · a trio is won ({number})"),
    word("eventEnd", "History · the game is won"),
    word("goalTrios", "Announcement and history · the goal: three trios"),
    word("goalConnected", "Announcement and history · the goal: two connected trios"),
    word("goalSevens", "Announcement and history · the goal: the trio of 7s"),
    word("momentLowest", "Moment · on the viewer's screen: a player asks for their lowest card ({player})"),
    word("momentHighest", "Moment · on the viewer's screen: a player asks for their highest card ({player})"),
  ],
  [{ name: "board", title: "Board" }],
)
