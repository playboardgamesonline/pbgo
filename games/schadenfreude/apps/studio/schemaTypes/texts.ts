import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/** A word of the board, one per language. The title names the holes that the board fills in */
const word = (name: string, title: string) => defineField({ name, title, type: "localeString", group: "board" })

/** The shared texts and the words of the board: the names are those of `src/lib/words.ts`, which `content/seed.test.ts` keeps equal to this list */
export const texts = createTexts(
  [
    word("start", "Announcement · the game starts"),
    word("goal", "Announcement · the goal, under the start ({target})"),
    word("roundNumber", "Announcement and ticker · a round ({number})"),
    word("led", "Ticker · the suit to follow ({suit})"),
    word("playPrompt", "Spoken · play a card"),
    word("followPrompt", "Spoken · follow a suit ({suit})"),
    word("playHere", "Spoken · the place where a card is played"),
    word("pick", "Spoken · a card of the hand ({card})"),
    word("named", "A card of a suit ({value}, {suit})"),
    word("jester", "A Jester ({value})"),
    word("total", "Plate · a total ({total}, {target})"),
    word("out", "Plate · a total over the goal"),
    word("momentCancelled", "Moment · a player cancels the viewer's card ({player})"),
    word("plays", "History · a card is played ({card})"),
    word("takes", "History · a player takes the trick ({cards})"),
    word("cancels", "History · two cards cancel each other ({cards})"),
    word("scores", "History · a round is over ({scores})"),
    word("overTheTop", "History · a player over the goal ({name}, {target})"),
    word("nobody", "Announcement · every total that counts is shared: nobody wins"),
    word("aid", "Reference card in front of a player (screen readers)"),
    word("dagger", "Suit · daggers"),
    word("potion", "Suit · potions"),
    word("axe", "Suit · axes"),
    word("helm", "Suit · helms"),
  ],
  [{ name: "board", title: "Board" }],
)
