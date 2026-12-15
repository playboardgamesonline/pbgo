import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/** A word of the board, one per language. The `title` names the placeholders that the board fills in: `{target}` and `{player}` (players), `{card}` and `{other}` (cards), `{points}` and `{number}`. */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of the board, in a Board tab: Flip 7's words that this game keeps, under Flip 7's names (its Deal is gone: the clock of the break deals the next round),
 * then the words of this game's own cards. A sentence of the history says what a player did and leaves out who: the ticker shows the player's name as the heading of their turn. The names are `WORD_FIELDS` of `src/lib/words.ts`, which
 * `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    word("hit", "Over the draw pile · hit (turn the next card over)"),
    word("stay", "Button beside the hand · stay (take no more cards this round)"),
    word("targetPlayer", "Spoken name of a player's zone, pressed to play the card on them ({target})"),
    word("targetCard", "Prompt · choose the player who gets the card ({card})"),
    word("promptMustHit", "Prompt · The Zero keeps you from staying ({card})"),
    word("promptSteal", "Prompt · choose the card to steal"),
    word("promptSwap", "Prompt · choose the two cards to swap"),
    word("promptSwapSecond", "Prompt · choose the second card of a Swap ({card})"),
    word("promptDiscard", "Prompt · choose the card to discard"),
    word("stealCard", "Spoken name of a card, pressed to steal it ({card}, {target})"),
    word("swapCard", "Spoken name of a card, pressed to swap it ({card}, {target})"),
    word("discardCard", "Spoken name of a card, pressed to discard it ({card}, {target})"),
    word("round", "Round ({number})"),
    word("firstTo", "Target score ({points})"),
    word("busted", "Status · bust"),
    word("stayed", "Status · stayed"),
    word("start", "Announcement · the game starts"),
    word("flip7", "Announcement · a Flip 7"),
    word("eventRound", "History · deals a round ({number})"),
    word("eventDeal", "History · is dealt a card ({card})"),
    word("eventHit", "History · hits ({card})"),
    word("eventFlip", "History · flips a card for a Flip Four ({card})"),
    word("eventMore", "History · takes the card of a Just One More ({card})"),
    word("eventStay", "History · stays ({points})"),
    word("eventBust", "History · busts ({card})"),
    word("eventPlay", "History · plays a card on a player ({card}, {target})"),
    word("eventKeep", "History · plays a card on themselves ({card})"),
    word("eventSteal", "History · steals a card ({card}, {target})"),
    word("eventSwap", "History · swaps two cards ({card}, {other}, {target}, {player})"),
    word("eventRemove", "History · discards a card of another player ({card}, {target})"),
    word("eventUnlucky", "History · loses the line to the Unlucky 7 ({card}, {other})"),
    word("eventDiscarded", "History · discards a card ({card})"),
    word("eventReshuffle", "History · shuffles the discard into a new deck"),
    word("eventFlip7", "History · makes a Flip 7"),
    word("eventEnd", "History · ends the round"),
    word("eventOver", "History · ends the game"),
    word("momentPlay", "Moment · on the viewer's screen: a player gives them a card ({player}, {card})"),
    word("momentSteal", "Moment · on the viewer's screen: a player steals a card of their line ({player}, {card})"),
    word("momentSwap", "Moment · on the viewer's screen: a player swaps a card of their line ({player})"),
    word("momentRemove", "Moment · on the viewer's screen: a player makes them discard a card ({player}, {card})"),
  ],
  [{ name: "board", title: "Board" }],
)
