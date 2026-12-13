import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"

/**
 * A word of the board, one per language. The `title` names the placeholders that the board fills in: `{number}` (the mission, a value printed on a card), `{count}` (the attempt going on), `{color}` (the name of a color), `{card}` (the spoken name of a card), `{task}` (the
 * spoken name of a task card), `{player}` (the name of a player, or JARVIS), `{member}`, `{first}` and `{last}` (the names of crew members).
 */
const word = (name: string, title: string, group: "board" | "turns" = "board") => defineField({ name, title, type: "localeString", group })

/** The tabs of the board's words: what the table writes and names (Board), and what the ticker says to do, the buttons beside the hand and what a screen reader says of what can be pressed (Board · turns) */
export const BOARD_GROUPS = [
  { name: "board", title: "Board" },
  { name: "turns", title: "Board · turns" },
]

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of The Crew's board: the mission and the attempt for the ticker, JARVIS's name and the commander's word on the plates, the spoken names of the cards, and
 * the words of the turns. The names are `WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list.
 */
export const texts = createTexts(
  [
    word("missionStatus", "Ticker · the mission played and the attempt going on ({number}, {count})"),
    word("jarvis", "Plate · the name of JARVIS, the third member of a crew of two"),
    word("commander", "Status · the commander of the attempt, under their name"),
    word("cardName", "Spoken · a color card ({color}, {number})"),
    word("rocketName", "Spoken · a rocket card ({number})"),
    word("taskName", "Spoken · a task card ({card})"),
    word("promptSeat", "Prompt · the commander seats JARVIS at two players ({player}: the other player)", "turns"),
    word("promptTokensSwap", "Prompt · mission 23: the commander may swap two tokens", "turns"),
    word("promptTokensShift", "Prompt · mission 40: the commander may move one token", "turns"),
    word("promptTokenTarget", "Prompt · missions 23 and 40: where the picked token goes", "turns"),
    word("promptTake", "Prompt · the viewer takes a task", "turns"),
    word("promptTakeJarvis", "Prompt · the commander takes a task for JARVIS", "turns"),
    word("promptAnswer", "Prompt · the viewer answers the commander's question", "turns"),
    word("promptAnswerJarvis", "Prompt · the commander answers for JARVIS", "turns"),
    word("promptPickDecision", "Prompt · the commander's decision: who takes every task", "turns"),
    word("promptPickDistribution", "Prompt · the commander's distribution: who takes this task", "turns"),
    word("promptPickQuestion", "Prompt · missions 5, 33 and 41: the member the commander names", "turns"),
    word("promptPickSilence", "Prompt · mission 11: the member with no radio", "turns"),
    word("promptDistress", "Prompt · the crew may send the distress signal", "turns"),
    word("promptHandover", "Prompt · five players: the crew may hand a task over", "turns"),
    word("promptHandoverTo", "Prompt · five players: who the picked task goes to", "turns"),
    word("promptRolesFirst", "Prompt · mission 50: who wins the first four tricks", "turns"),
    word("promptRolesLast", "Prompt · mission 50: who wins the last trick", "turns"),
    word("considerDistress", "Proposal · the distress signal at two players ({player}: who proposes it)", "turns"),
    word("considerDistressLeft", "Proposal · the distress signal, cards passed to the left ({player})", "turns"),
    word("considerDistressRight", "Proposal · the distress signal, cards passed to the right ({player})", "turns"),
    word("considerHandover", "Proposal · a task handed over ({player}, {task}, {member}: who gets it)", "turns"),
    word("considerRoles", "Proposal · mission 50's roles ({player}, {first}: the first four tricks, {last}: the last)", "turns"),
    word("promptGive", "Prompt · the distress pass ({player}: who gets the card)", "turns"),
    word("promptWindow", "Prompt · before a trick, the viewer may still communicate", "turns"),
    word("promptLead", "Prompt · the viewer leads the trick", "turns"),
    word("promptLeadOrCommunicate", "Prompt · the viewer leads the trick and may still communicate", "turns"),
    word("promptFollow", "Prompt · the viewer follows a color ({color})", "turns"),
    word("promptFollowRocket", "Prompt · the viewer follows the rockets", "turns"),
    word("promptJarvis", "Prompt · the commander plays for JARVIS", "turns"),
    word("promptCommunicate", "Prompt · the viewer picks the card to communicate", "turns"),
    word("seatAfterMe", "Button · JARVIS seated after the commander", "turns"),
    word("seatAfterPlayer", "Button · JARVIS seated after the other player ({player})", "turns"),
    word("answerYes", "Button · the answer yes", "turns"),
    word("answerNo", "Button · the answer no", "turns"),
    word("answerWell", "Button · mission 5: the viewer feels well", "turns"),
    word("answerIll", "Button · mission 5: the viewer feels unwell", "turns"),
    word("distressSend", "Button · the distress signal proposed at two players", "turns"),
    word("distressLeft", "Button · the distress signal proposed, cards to the left", "turns"),
    word("distressRight", "Button · the distress signal proposed, cards to the right", "turns"),
    word("accept", "Button · a proposal accepted", "turns"),
    word("refuse", "Button · a proposal refused", "turns"),
    word("communicate", "Button · the viewer starts to communicate", "turns"),
    word("playInstead", "Button · the viewer plays instead of communicating", "turns"),
    word("keepTokens", "Pass button, spoken · missions 23 and 40: the tokens left as they lie", "turns"),
    word("noDistress", "Pass button, spoken · no distress signal", "turns"),
    word("noHandover", "Pass button, spoken · no task handed over", "turns"),
    word("nothingMore", "Pass button, spoken · nothing to communicate before the trick", "turns"),
    word("playNamed", "Spoken · a card to play ({card})", "turns"),
    word("giveNamed", "Spoken · a card to give in the distress pass ({card})", "turns"),
    word("communicateNamed", "Spoken · a card to communicate ({card})", "turns"),
    word("takeNamed", "Spoken · a task to take ({task})", "turns"),
    word("tokenNamed", "Spoken · missions 23 and 40: a task whose token moves ({task})", "turns"),
    word("tokenOntoNamed", "Spoken · missions 23 and 40: where the token goes ({task})", "turns"),
    word("handoverNamed", "Spoken · five players: a task to hand over ({task})", "turns"),
    word("pickNamed", "Spoken · a crew member to choose ({player})", "turns"),
  ],
  BOARD_GROUPS,
)
