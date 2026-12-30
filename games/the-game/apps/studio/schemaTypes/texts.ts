import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/** A word of the board, one per language. The `title` names the placeholders that the board fills in */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/** The shared texts and the words of the board, whose names are `WORD_FIELDS` of `src/lib/words.ts` (`board-words.test.ts` keeps them equal) */
export const texts = createTexts(
  [
    word("perTurn", "Status · the cards a turn takes ({count})"),
    word("start", "Announcement · the game starts"),
    word("target", "Announcement · what to do"),
    word("yourTurn", "Announcement · the viewer’s turn"),
    word("noDeck", "Announcement · the draw pile runs out"),
    word("oneEnough", "Announcement · what an empty draw pile changes"),
    word("won", "Announcement · the 98 cards are laid"),
    word("lost", "Announcement · nobody can go on"),
    word("left", "Announcement · the cards left ({count})"),
    word("excellent", "Announcement · under ten cards left ({count})"),
    word("excellentOne", "Announcement · one card left"),
    word("momentWant", "Moment · a player would like to play on a pile ({player})"),
    word("begin", "Button · begin the game"),
    word("beginShort", "Button · begin the game, two short words"),
    word("endTurn", "Button · end the turn, spoken"),
    word("endShort", "Button · end the turn, two or three short words"),
    word("pick", "A card of the hand, spoken ({value})"),
    word("layOn", "A pile a card goes on, spoken ({pile})"),
    word("askPile", "A pile while another player plays, spoken ({pile})"),
    word("pileUp", "A pile going up, in a sentence ({top})"),
    word("pileDown", "A pile going down, in a sentence ({top})"),
    word("want", "Button over a pile · the player would like to play there"),
    word("unwant", "Button over a pile · the player takes it back"),
    word("promptBegin", "Ticker · who begins, spoken"),
    word("promptPlay", "Ticker · the cards still to lay, spoken ({count})"),
    word("promptPlayOne", "Ticker · one card still to lay, spoken"),
    word("promptMore", "Ticker · go on or end the turn, spoken"),
    word("shortUp", "The way up, in the history"),
    word("shortDown", "The way down, in the history"),
    word("lineBegan", "History · a player begins"),
    word("linePlayed", "History · a card is laid ({value}, {pile})"),
    word("lineJumped", "History · a card goes ten back ({value}, {pile})"),
    word("lineDrew", "History · cards are drawn ({count})"),
    word("lineDeckEmpty", "History · the draw pile runs out"),
    word("lineStuck", "History · a player cannot go on"),
  ],
  [{ name: "board", title: "Board" }],
)
