import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/**
 * A word of the board, one per language. The `title` names the placeholders that the board fills in: `{number}` (a round, the number of a card), `{count}` (the rounds of a game, the cards dealt, a bid), `{tricks}` (the tricks a player took), `{suit}` (the name of a suit), `{card}` (the name of a card),
 * `{points}` (the points of a round, with their sign), `{player}` (Graybeard's ghost), `{players}`, `{winners}`, `{bids}` and `{scores}` (players, with their bids or their points).
 */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of Skull King's board: the announcements that are the game's own, the round for the ticker, what the ticker says to do, a player's bid, their tricks and the points of
 * a round on their plate, the window of the Tigress, the spoken names, Graybeard's ghost and the sentences of the history. The names are `WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    word("start", "Announcement · the game starts"),
    word("roundNumber", "Announcement · a round is dealt ({number})"),
    word("extraRound", "Announcement · a round played off a tie for the highest total ({number})"),
    word("bidsShown", "Announcement · the last bid is in and every bid is shown"),
    word("roundOf", "Ticker · the round going on and the rounds of a game ({number}, {count})"),
    word("bidPick", "Ticker · press the number of tricks to bid, from 0 to the cards dealt ({count})"),
    word("bidChange", "Ticker · the bid made, which another number changes until every bid is in ({count})"),
    word("playCard", "Ticker · play a card"),
    word("followSuit", "Ticker · play a card, the lead suit named ({suit})"),
    word("bidStatus", "A player's bid card, spoken, once every bid is shown ({count})"),
    word("tricksStatus", "Status · the tricks a player took this round over their bid ({tricks}, {count})"),
    word("roundPoints", "Status · the points of the round that was scored ({points})"),
    word("tigressHint", "Window of the Tigress · a Pirate or an Escape"),
    word("asPirate", "Window of the Tigress · played as a Pirate"),
    word("asEscape", "Window of the Tigress · played as an Escape"),
    word("bidNumber", "A number of the bid cards, spoken ({count})"),
    word("playNamed", "A card of the hand that can be played, spoken ({card})"),
    word("cardName", "A suited card, spoken ({suit}, {number})"),
    word("ghost", "Graybeard's ghost, the third hand at two players: his plate"),
    word("eventRound", "History · a round is dealt ({number}, {count})"),
    word("eventBid", "History · the viewer's own bid ({count})"),
    word("eventBidHidden", "History · another player has bid, before the bids are shown"),
    word("eventBids", "History · every bid is shown ({bids})"),
    word("eventPlay", "History · a card is played ({card})"),
    word("eventTigressPirate", "History · the Tigress is played as a Pirate ({card})"),
    word("eventTigressEscape", "History · the Tigress is played as an Escape ({card})"),
    word("eventGhostPlay", "History · Graybeard's ghost turns his top card over ({player}, {card})"),
    word("eventTrick", "History · a player wins the trick ({card})"),
    word("eventGhostTrick", "History · Graybeard's ghost wins the trick ({player}, {card})"),
    word("eventScored", "History · a round is scored ({number}, {scores})"),
    word("eventTie", "History · a tie for the highest total, another round is played ({players})"),
    word("eventOver", "History · the game is won ({winners})"),
  ],
  [{ name: "board", title: "Board" }],
)
