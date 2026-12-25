/**
 * What the board plays before the players can read the hand they are dealt. The server's clock knows nothing of it: a game that shows a hand for a few seconds only (a look at the start of a round) and starts that clock with the deal
 * gives a look that is over before the cards are on the screen. Such a game waits for this long first, the hands still hidden from everybody, and starts its clock then.
 *
 * Both are the longest a board takes, with the time of a request, so that the look is the same for every player. The lengths they cover are the table's (`TRANSITIONS` of `@pbgo/table`): a test of the game that uses them compares the two
 * (`games/pili-pili/src/components/board/look.test.ts`).
 */

/** From the moment the table goes live (`begin`) to the first hand in the players' hands: the start screen goes, the table opens, the cards are dealt. In seconds */
export const OPENING_DEAL_SECONDS = 7

/** From the deal of a next round to the new hand in the players' hands: the cards of the round before are gathered and put away, then the new ones are dealt. In seconds */
export const ROUND_DEAL_SECONDS = 10
