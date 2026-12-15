import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/**
 * A word of the board, one per language. The `title` names the placeholders that the board fills in: `{number}` (a round, a Play Area), `{count}` (letter tokens or rounds), `{value}` (the two values of a card, its active value first), `{target}` and
 * `{player}` (the name of a player).
 */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of dnup's board, each from the rulebook of its language: the four controls of a turn and the pad that deals, what the ticker says (the round, what
 * wins, the Play Area of the turn, what to do), the subtitle of the first announcement, the names a screen reader says, the score of the winner, and the sentences of the history, one for each event of the log. The names are `WORD_FIELDS` of
 * `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    word("play", "Action A · play a set (the pad)"),
    word("add", "Action B · add 1 card (over a set)"),
    word("take", "Action C · take a set (over a set)"),
    word("rotate", "Action D · rotate the hand (the pad)"),
    word("round", "Round ({number})"),
    word("tokensToWin", "Letter tokens that win ({count})"),
    word("roundsToWin", "Rounds that win, and the score of the winner, two players ({count})"),
    word("playArea", "Play Area of the turn, two players ({number})"),
    word("goal", "Announcement · the goal of the game"),
    word("prompt", "Ticker · what to do on a turn"),
    word("card", "A card, spoken ({value})"),
    word("addTo", "A set to add 1 card to, spoken ({target})"),
    word("takeFrom", "A set to take, spoken ({target})"),
    word("tokens", "Score of the winner · letter tokens ({count})"),
    word("eventRound", "History · a round begins ({number})"),
    word("eventDiscard", "History · a set is discarded as a turn begins"),
    word("eventPlay", "History · a set is played (A)"),
    word("eventAdd", "History · 1 card is added to a set (B) ({target})"),
    word("eventTake", "History · a set is taken (C) ({target})"),
    word("eventRotate", "History · a hand is rotated (D)"),
    word("eventBack", "History · a beaten set goes back to its player's hand ({player})"),
    word("eventBeaten", "History · a beaten set is discarded ({player})"),
    word("eventFirst", "History · the first player out of cards"),
    word("eventSecond", "History · the second player out of cards"),
    word("eventRoundWon", "History · a round won, two players"),
    word("eventEnd", "History · the round ends"),
    word("eventOver", "History · the game is won"),
    word("momentAdd", "Moment · on the viewer's screen: a player adds a card to their set ({player})"),
    word("momentTake", "Moment · on the viewer's screen: a player takes their set ({player})"),
  ],
  [{ name: "board", title: "Board" }],
)
