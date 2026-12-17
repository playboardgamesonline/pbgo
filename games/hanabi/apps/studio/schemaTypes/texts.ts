import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"
import { expansionNote, RATINGS, ratingField } from "./constants"

const pointsOf = ({ from, to }: { from: number; to: number }) => (from === to ? `${from} points` : `${from} to ${to} points`)

/**
 * A word of the board, one per language. The `title` names the placeholders that the board fills in: `{player}` and `{target}` (the names of players), `{told}` (a colour's name or a value), `{card}` (a card, its colour's name and its value), `{color}` (a
 * colour's name), `{count}` (a number of cards or of turns), `{number}` (a place in the viewer's hand), `{score}` (the points of the table) and `{rating}` (the name of its rating).
 */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine), the words of Hanabi's score ratings in a tab of their own (one field per rating, lowest first, each with the rating and its sentence; the points in the title
 * are the rulebooks', 2019 booklet, pp. 6–7, Grands Feux rulebook, p. 9: which rating a score gets is the engine's to compute), and the words of the board in another: what the ticker says to do, the words over the objects of the table and on the
 * controls at the foot of the screen, what a screen reader says, the announcements that are the game's own and the sentences of the history, one for each event of the log. The names of the board's words are `WORD_FIELDS` of `src/lib/words.ts`,
 * which `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    ...RATINGS.map((rating) =>
      defineField({
        name: ratingField(rating.value),
        title: [rating.title, pointsOf(rating), expansionNote(rating.extension)].filter(Boolean).join(" · "),
        type: "object",
        group: "ratings",
        options: { collapsible: false },
        fields: [
          defineField({ name: "label", title: "Rating", type: "localeString" }),
          defineField({ name: "line", title: "Sentence", type: "localeString" }),
        ],
      }),
    ),
    word("yourMove", "Ticker · the viewer's turn: give information or pick a card"),
    word("noClueToken", "Ticker · the viewer's turn with no blue token in the lid"),
    word("playOrDiscard", "Ticker · a card of the hand picked: play it or discard it"),
    word("playOnly", "Ticker · a card of the hand picked, the 8 blue tokens in the lid: play it"),
    word("tellTeammate", "Ticker · a teammate picked: a colour or a value to tell ({player})"),
    word("moveOwnCard", "Ticker · a card of the hand picked out of turn: move it or shift it"),
    word("lastRoundStatus", "Ticker · the last round and the turns left ({count})"),
    word("play", "Fireworks · play a card, over the fireworks"),
    word("discard", "Discard pile · discard a card, over the pile"),
    word("give", "Button · give the information"),
    word("moveLeft", "Button · move a card of the hand one place to the left"),
    word("moveRight", "Button · move a card of the hand one place to the right"),
    word("shift", "Button · shift a card of the hand out of line"),
    word("unshift", "Button · put a card of the hand back in line"),
    word("teammate", "Hand of a teammate, spoken ({player})"),
    word("yourCard", "Card of the viewer's hand, spoken ({number})"),
    word("start", "Announcement · the game starts"),
    word("lastRound", "Announcement · the last round"),
    word("lastRoundDetail", "Announcement · the last round, under it"),
    word("eventStart", "History · the first player"),
    word("eventClue", "History · information given ({target}, {told}, {count})"),
    word("eventClueNone", "History · information that points at no card ({target}, {told})"),
    word("eventDiscard", "History · a card discarded ({card})"),
    word("eventPlay", "History · a card played on its firework ({card})"),
    word("eventMistake", "History · a card that fits no firework ({card})"),
    word("eventComplete", "History · a firework complete ({color})"),
    word("eventBonus", "History · the blue token a complete firework brings back"),
    word("eventDraw", "History · a card drawn"),
    word("eventLastRound", "History · the last card drawn"),
    word("endMistakes", "History and announcement · the game lost to the third mistake"),
    word("endFireworks", "History · the five fireworks complete"),
    word("endLastRound", "History · the last round played"),
    word("eventScore", "History · the score and its rating ({score}, {rating})"),
    word("bonusTile", "Ticker · a bonus tile of 5 Flamboyants the viewer applies ({tile})"),
    word("eventTile", "History · a bonus tile of 5 Flamboyants turned ({tile})"),
    word("eventTileLost", "History · a bonus tile turned that has nothing to take ({tile})"),
    word("eventRecycle", "History · a card of the discard pile shuffled back into the draw pile ({card})"),
    word("eventReplay", "History · a card of the discard pile laid on its firework ({card})"),
    word("momentClue", "Moment · on the viewer's screen: a teammate told them a colour or a value; how many of their cards it points at and the colour or value follow it, drawn ({player})"),
  ],
  [
    { name: "ratings", title: "Score ratings" },
    { name: "board", title: "Board" },
  ],
)
