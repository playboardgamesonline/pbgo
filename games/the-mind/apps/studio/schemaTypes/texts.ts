import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/** A word of the board, one per language. The `title` names the placeholders that the board fills in */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/** The shared texts and the words of the board, whose names are `WORD_FIELDS` of `src/lib/words.ts` (`board-words.test.ts` keeps them equal) */
export const texts = createTexts(
  [
    word("together", "Status · nobody has a turn"),
    word("raised", "Status · the hands raised for a star ({count}, {needed})"),
    word("focusing", "Status · the count before the cards"),
    word("readyCount", "Status · the players who are ready ({count}, {needed})"),
    word("levelOf", "Status · the level ({level}, {levels})"),
    word("start", "Announcement · the game starts"),
    word("level", "Announcement · the next level ({level})"),
    word("rewardStar", "Announcement · a star to win"),
    word("rewardLife", "Announcement · a life to win"),
    word("levelDone", "Announcement · a level is cleared ({level})"),
    word("gainedStar", "Announcement · a star is won"),
    word("gainedLife", "Announcement · a life is won"),
    word("mistake", "Announcement · a card played too soon"),
    word("mistakeLost", "Announcement · what a mistake costs"),
    word("starThrown", "Announcement · a star is thrown"),
    word("starSubtitle", "Announcement · what a star does"),
    word("stopped", "Announcement · a player asks to stop"),
    word("stoppedBy", "Announcement · what a stop does"),
    word("won", "Announcement · every level is cleared"),
    word("lost", "Announcement · the last life is lost"),
    word("cleared", "Announcement · the levels cleared ({level}, {levels})"),
    word("momentStar", "Moment · a player asks for a star ({player})"),
    word("momentRefused", "Moment · a player refuses the star ({player})"),
    word("ready", "Button · ready, spoken"),
    word("play", "Button · play the lowest card, spoken ({value})"),
    word("star", "Button · ask for a star, spoken"),
    word("starAgree", "Button · agree to a star, spoken"),
    word("starBack", "Button · lower one’s hand, spoken"),
    word("starNo", "Button · refuse a star, spoken"),
    word("promptReady", "Ticker · say one is ready, spoken"),
    word("promptPlay", "Ticker · play a card, spoken"),
    word("linePlayed", "History · a card is played ({value})"),
    word("lineMistake", "History · a mistake ({cards})"),
    word("lineStopped", "History · a player asks to stop"),
    word("lineStarAsked", "History · a hand goes up"),
    word("lineStarBack", "History · a hand goes down"),
    word("lineStarRefused", "History · a star is refused"),
    word("lineStar", "History · a star is thrown ({cards})"),
    word("lineCleared", "History · a level is cleared ({level})"),
  ],
  [{ name: "board", title: "Board" }],
)
