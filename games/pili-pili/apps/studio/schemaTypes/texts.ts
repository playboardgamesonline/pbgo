import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/**
 * A word of the board, one per language. The `title` names the placeholders that the board fills in: `{number}` (a round, the number of a card), `{count}` (Pilis, cards, tricks, a bet), `{bet}` and `{tricks}`
 * (a player's bet and the tricks they won), `{card}` and `{cards}` (names of cards), `{value}` (the Joker's value), `{mission}` (the name of a Mission card), `{player}`, `{partner}`, `{players}` and `{winners}`
 * (names of players), `{pilis}` (the players with what a round gave them).
 */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of Pili Pili's board: the announcements, a player's Pilis and bet on their plate, the windows of a bet
 * and of the Joker's value, what the ticker says to do, the spoken names, the moments of information and the sentences of the history. The names are `WORD_FIELDS` of `src/lib/words.ts`, which
 * `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    word("start", "Announcement · the game starts"),
    word("roundNumber", "Announcement · a round is dealt ({number})"),
    word("pilisLimit", "Announcement · the Pilis that end the game ({count})"),
    word("pilis", "Plate · a player's Pilis ({count})"),
    word("betStatus", "Plate · a player's bet and the tricks they won ({bet}, {tricks})"),
    word("roundPilis", "Plate · what the round gave a player ({count})"),
    word("joker", "The Joker's name, spoken and on its stand-in"),
    word("bet", "Button · bet"),
    word("betTitle", "Window of the bet · title"),
    word("betDescription", "Window of the bet · the tricks of the round ({count})"),
    word("jokerTitle", "Window of the Joker · title"),
    word("jokerDescription", "Window of the Joker · the values it may take"),
    word("play", "Button · play, and a hidden card, spoken"),
    word("promptBet", "Ticker · bet"),
    word("promptPlay", "Ticker · play a card"),
    word("promptPass", "Ticker · pick the cards to pass ({count})"),
    word("promptPartner", "Ticker · pick a partner"),
    word("promptPick", "Ticker · pick a player to swap with"),
    word("promptGive", "Ticker · pick the card to give in a swap"),
    word("cardName", "A numbered card, spoken ({number})"),
    word("playNamed", "A card of the hand that can be played, spoken ({card})"),
    word("playHere", "The trick, spoken, where a card is played"),
    word("givePlayer", "A player the cards picked go to, spoken ({player})"),
    word("pickPlayer", "A player who can be picked, spoken ({player})"),
    word("momentPassed", "Moment · another player passes cards to you ({player})"),
    word("momentPicked", "Moment · another player picks you to swap ({player})"),
    word("momentSwapped", "Moment · the card a swap gave you ({player})"),
    word("momentPartner", "Moment · another player picks you as partner ({player})"),
    word("eventRound", "History · a round is dealt with its Mission ({number}, {count}, {mission})"),
    word("eventRoundPlain", "History · a round is dealt with no Mission ({number}, {count})"),
    word("eventHidden", "History · the look is over, the hands are hidden"),
    word("eventBet", "History · a bet ({count})"),
    word("eventPassed", "History · cards passed, named for the two players only ({count}, {player}, {cards})"),
    word("eventDrawn", "History · one more card drawn, named for its player only ({card})"),
    word("eventChose", "History · a player has chosen in a step played at once"),
    word("eventPartner", "History · a player and the partner they picked ({player}, {partner})"),
    word("eventPlay", "History · a card is played ({card})"),
    word("eventPlayJoker", "History · the Joker is played with its value ({card}, {value})"),
    word("eventTrick", "History · a player wins the trick ({card})"),
    word("eventHot", "History · a player wins a trick with a hot number ({card})"),
    word("eventSwap", "History · the winner picks a player to swap with ({player})"),
    word("eventSwapped", "History · two players swap a card, named for them only ({players}, {cards})"),
    word("eventScored", "History · a round is scored ({number}, {pilis})"),
    word("eventOver", "History · the game is won ({winners})"),
  ],
  [{ name: "board", title: "Board" }],
)
