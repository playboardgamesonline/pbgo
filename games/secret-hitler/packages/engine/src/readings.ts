/**
 * The readings of the open points of the rules spec (`docs/games/secret-hitler/rules.md`, Open points) that a switch can change. Each is the reading the spec proposes, still "to validate" by the
 * owner: flip a constant here and the engine follows. The open points that are no switch are named where they are coded:
 *
 * - "The powers of the Fascist tracks" and "The boards": `FASCIST_TRACKS` and `trackOf` in `catalogue.ts`.
 * - "The rotation skips the executed": `nextCandidate` in `machine.ts` (always: an executed player has left the game, p. 5).
 * - "Who a power may choose": `powerTargets` in `machine.ts` (another living player; Investigate also refuses a player already investigated).
 * - "Policies the tracker enacts and the thresholds": every Fascist Policy enacted counts, whoever enacted it (`machine.ts`, `fascistCount`).
 * - "Talk during the Legislative Session": nothing to code; the President hands both Policies over in one step (`discard`) and the engine offers no random choice.
 * - "A player who is away": `autoplay.ts`.
 * - "What is shown when the game ends": `REVEAL_ROLES_AT_END` below and `view.ts`.
 * - "The first Presidential Candidate": `setup.ts` (the seat drawn is the first candidate; the placard moves from the second round on).
 * - "A vote is final": `actions.ts` (a second vote in the same election is refused with `ALREADY_VOTED`).
 * - "The end of the Policy Peek": `endPeek` in `round.ts` (the President's acknowledgement ends the phase).
 * - "The President sees the two Policies handed over": `handOf` in `view.ts`.
 * - "The last ballots stay face up": `ballots` in `round.ts` (`resolveVote`) and `view.ts`, replaced at the next election.
 * - "An executed player who was not Hitler": `notHitler` in `view.ts`.
 * - "The deck runs low", the check before a draw: `drawPolicies` in `round.ts` (chaos reshuffles a low deck before it draws).
 */

/** "Five players or fewer alive": the easing of the term limits counts the living players, so a game of 6 or more falls under it after executions (p. 4). */
export const TERM_LIMITS_COUNT_LIVING = true

/** "Five players or fewer alive": with this many players in the game or fewer, only the last elected Chancellor is term-limited (p. 4). */
export const TERM_LIMITS_EASE_AT = 5

/**
 * "The Special Election vote fails": after a Special Election the presidency goes back to the left of the President who called it, whatever the special round ended in (p. 5). Set to `false` and a
 * special round that elects no government (failed vote) passes the presidency on from the special candidate instead.
 */
export const SPECIAL_ELECTION_ALWAYS_RETURNS = true

/** "A veto that fills the Election Tracker": a veto that is the third failure in a row enacts the top Policy, as three failed votes do (pp. 4, 6). */
export const VETO_CAN_CAUSE_CHAOS = true

/** "Term limits after a veto": a government elected then vetoed is the last elected one, and its members are term-limited at the next nomination (pp. 3, 6). */
export const VETOED_GOVERNMENT_IS_TERM_LIMITED = true

/** "The deck runs low": the deck is checked, and reshuffled with the discard when it holds fewer than three, after a vetoed session too (pp. 4-5). */
export const RESHUFFLE_AFTER_VETO = true

/** "What is shown when the game ends": every role is revealed to everybody once the game is over; discarded Policies stay hidden (p. 4). */
export const REVEAL_ROLES_AT_END = true
