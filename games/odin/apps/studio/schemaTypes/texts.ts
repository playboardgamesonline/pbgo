import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/** A word of the board, one per language. The `title` names the placeholders that the board fills in: `{number}` (the hand, a number of a card), `{count}` (the points that end the game), `{points}` (the points of a hand), `{colors}` and `{color}` (the names of colours), `{card}` and `{cards}` (the names of cards), `{value}` and `{over}` (the value of a set and of the set it beats), `{player}` and `{winners}` (the names of players) and `{scores}` (the points of the others). */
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
    word("pickLead", "Ticker · choose a card to start the round"),
    word("pickLeadWhole", "Ticker · choose a card, or the whole hand (all of one number or one colour)"),
    word("leadWhole", "Ticker · the cards picked are neither one card nor the whole hand"),
    word("playLead", "Ticker · press the middle of the table to start the round"),
    word("pickFollow", "Ticker · choose cards to play on the set in the middle, or pass"),
    word("cannotPlay", "Ticker · nothing in the hand beats the set in the middle"),
    word("wrongCount", "Ticker · as many cards as the set in the middle, or one more"),
    word("tooLow", "Ticker · the cards picked are not worth more than the set in the middle"),
    word("takeOne", "Ticker · press the card in the middle to play and take it back"),
    word("takeChoose", "Ticker · press the card of the middle to take back"),
    word("playLast", "Ticker · press the middle to play the last cards"),
    word("pass", "Button · pass"),
    word("deal", "Button · deal the next hand"),
    word("cardName", "A card, spoken ({color}, {number})"),
    word("pickCard", "A card of the hand, spoken ({card})"),
    word("takeBack", "A card of the middle, spoken ({card})"),
    word("playHere", "The middle of the table, spoken"),
    word("eventOut", "History · the two colours out of the game, at two players ({colors})"),
    word("eventDeal", "History · a hand is dealt ({number})"),
    word("eventLead", "History · a round is started ({cards}, {value})"),
    word("eventPlay", "History · a set is played on the middle, a card taken back ({cards}, {value}, {over}, {card})"),
    word("eventPlayLast", "History · the last cards of a hand are played on the middle ({cards}, {value}, {over})"),
    word("eventPass", "History · a player passes"),
    word("eventCleared", "History · every player but one passed: the round is over ({player})"),
    word("eventEnd", "History · a hand is over, the points of the others ({scores})"),
    word("eventOver", "History · the game is won ({winners})"),
  ],
  [{ name: "board", title: "Board" }],
)
