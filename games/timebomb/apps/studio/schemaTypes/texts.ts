import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/**
 * A word of the board, one per language. The `title` names the placeholders that the board fills in: `{number}` and `{rounds}` (the round and the rounds of a game), `{count}` (a number of cuts or of wires), `{safe}`, `{defusing}` and `{bomb}`
 * (how many wires of each kind), `{wires}` (the wires each player is dealt), `{target}` (the name of a player), `{wire}` (the name of a wire card) and `{team}` (the name of a team).
 */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of TimeBomb's board: what the ticker says of the round and of the viewer's own wires, what it tells the holder of the wire cutters to do, the
 * announcements that are the game's own (the wires to find, the team that won and how), the spoken name of a wire that can be cut, and the sentences of the history, one for each event of the log. The names are `WORD_FIELDS` of `src/lib/words.ts`,
 * which `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    word("round", "Ticker · the round ({number}, {rounds})"),
    word("cutsLeft", "Ticker · the cuts left in the round ({count})"),
    word("yourWires", "Ticker · the viewer's own wires, a label"),
    word("wireCounts", "Ticker and history · how many wires of each kind ({safe}, {defusing}, {bomb})"),
    word("cutPrompt", "Ticker · the holder of the wire cutters cuts a wire"),
    word("defusingToFind", "Announcement · the defusing wires to find ({count})"),
    word("teamWins", "Announcement and end · a team wins ({team})"),
    word("endDefused", "Announcement · every defusing wire was found"),
    word("endExploded", "Announcement · the bomb was cut"),
    word("endTime", "Announcement · the fourth round ended"),
    word("cutWire", "A wire that can be cut, spoken ({number}, {target})"),
    word("eventRole", "History · a player looks at their role card"),
    word("eventRound", "History · a round is dealt ({number}, {wires})"),
    word("eventLook", "History · a player looks at their wires"),
    word("eventCut", "History · a wire is cut ({target}, {wire})"),
    word("eventReveal", "History · everything is turned face up at the end"),
    word("momentCut", "Moment · on the viewer's screen: a player cuts one of their wires ({player})"),
  ],
  [{ name: "board", title: "Board" }],
)
