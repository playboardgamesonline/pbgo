import type { CardFace, LogEntry, OptionValues, PlayerResult, Results, Step, Submissions } from "@pbgo/engine-kit"
import type { Party, Power, RoleKey, TrackKey } from "./catalogue"

/**
 * Secret Hitler: the types the engine and the board share (rules spec `docs/games/secret-hitler/rules.md`).
 *
 * A card is a number in the state: the opaque id it holds (`roleIds` and `policyIds`, issued at setup; the Policies are issued new ids whenever the deck is reshuffled, so that nobody can follow a
 * tile back into the deck). What it is comes from the catalogue (`catalogue.ts`), which is never stored.
 *
 * Hidden: every role but the viewer's own and the ones the night shows them (p. 3), the order of the deck, the Policies in the hands of the government (the President's three, the Chancellor's two)
 * from everybody else, the Policy Peek from everybody but the President, the result of an investigation from everybody but the President who made it, and the discarded Policies from everybody who did
 * not hold them (pp. 4-5). Public: the two tracks, the Election Tracker, the placards, the votes once revealed, the term-limited, investigated and executed players, and how many tiles the deck and the
 * discard hold. Every role is shown once the game is over (the reading proposed for "What is shown when the game ends").
 */

/** A Secret Role card a viewer sees: the id it holds and the role. */
export type RoleFace = { id: number; role: RoleKey }

/** A Policy tile a viewer sees: the id it holds and its party. */
export type PolicyFace = CardFace<Party>

/** How a game ends (pp. 2, 4-5): five Liberal Policies, Hitler executed, six Fascist Policies, or Hitler elected Chancellor in the danger zone. */
export type Ending = "liberalPolicies" | "hitlerExecuted" | "fascistPolicies" | "hitlerElected"

/**
 * Where the round stands.
 * - `nominate`: the Presidential Candidate names a Chancellor Candidate (pp. 3-4).
 * - `vote`: every living player votes Ja! or Nein, at once (p. 4).
 * - `president`: the President discards one of the three Policies drawn (p. 4).
 * - `chancellor`: the Chancellor enacts one of the two Policies handed over, or asks for a veto once it is unlocked (pp. 4, 6).
 * - `veto`: the President agrees to the Chancellor's veto or refuses it (p. 6).
 * - `investigate`, `specialElection`, `peek`, `execution`: the President uses the power the Policy granted (p. 5).
 * - `over`: the game is over.
 */
export type Phase = "nominate" | "vote" | "president" | "chancellor" | "veto" | Power | "over"

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the piles, the tracks), never from the keys of an object: it is stored as `jsonb`, which does not keep them (`votes`
 * is read in seat order through `seats`).
 */
export type State = {
  /** The options of the table, resolved (there are none). */
  options: OptionValues
  /** Player ids in seat order, clockwise: the player on the left of seat 3 is seat 4. */
  seats: string[]
  /** `roleIds[card]` is the id the role card at index `card` of `ROLE_CARDS` holds. */
  roleIds: number[]
  /** `policyIds[tile]` is the id the Policy tile at index `tile` of `POLICY_CARDS` holds now (they change at each reshuffle). */
  policyIds: number[]
  /** Saved position of the stream of the shuffles (the roles, the first candidate and every reshuffle). */
  rng: number
  /** Saved position of the side stream that issues the ids of the cards. */
  idsRng: number
  /** By seat: the id of the role card dealt, for the whole game (p. 2). */
  roles: number[]
  /** The Policy deck, face down, the top first. */
  deck: number[]
  /** The Discard pile, face down. */
  discard: number[]
  /** The Liberal Policies enacted, in the order they were. */
  liberal: number[]
  /** The Fascist Policies enacted, in the order they were. */
  fascist: number[]
  /** The Election Tracker: failed governments in a row, 0 to 2 (p. 4). */
  tracker: number
  /** The Presidential Candidate, then President, of the round. */
  president: number
  /** The seat from whose left the next regular Presidential Candidate is found: the President of the round, or the President who called a Special Election (p. 5). */
  rotation: number
  /** The Chancellor Candidate, then Chancellor, of the round; `null` before the nomination. */
  chancellor: number | null
  /** The President and the Chancellor of the last government elected, who are term-limited (p. 3); `null` at the start and after the tracker enacted a Policy (p. 4). */
  lastElected: { president: number; chancellor: number } | null
  /** The votes of the election going on, by player id, `null` until cast (p. 4); the living players only. Empty outside a vote. */
  votes: Submissions<boolean>
  /** The ballots of the last election, by seat, revealed to all (p. 4): `null` for a player who did not vote (executed). `null` before the first election. */
  ballots: (boolean | null)[] | null
  /** The Policies in the hands of the government: the President's three, then the Chancellor's two (p. 4). Empty outside a Legislative Session. */
  hand: number[]
  /** The Chancellor asked for a veto in this session, and the President refused it (p. 6): it cannot be asked again. */
  vetoRefused: boolean
  /** The seats investigated, in order, by the President who did (p. 5). */
  investigations: { by: number; target: number }[]
  /** The seats executed, in order (p. 5). */
  executed: number[]
  /** The Chancellors elected in the danger zone who were thus shown not to be Hitler (p. 4), in order. */
  notHitler: number[]
  phase: Phase
  /** How the game ended, `null` while it goes on. */
  ending: Ending | null
}

/**
 * What a player can do.
 * - `nominate`: the Presidential Candidate names `chancellor` (a player id) as Chancellor Candidate (pp. 3-4).
 * - `vote`: a living player votes, `ja` true for Ja!, false for Nein (p. 4). A vote is final.
 * - `discard`: the President discards `policy` (an id of their three) and hands the other two to the Chancellor (p. 4).
 * - `enact`: the Chancellor enacts `policy` (an id of their two) and discards the other (p. 4).
 * - `veto`: the Chancellor asks to veto the session, once the veto is unlocked (p. 6).
 * - `answerVeto`: the President agrees to the veto (`agree` true) or refuses it (p. 6).
 * - `investigate`, `specialElection`, `execute`: the President uses the power on `target`, a player id (p. 5).
 * - `endPeek`: the President has looked at the Policy Peek (p. 5).
 */
export type Action =
  | { type: "nominate"; playerId: string; chancellor: string }
  | { type: "vote"; playerId: string; ja: boolean }
  | { type: "discard"; playerId: string; policy: number }
  | { type: "enact"; playerId: string; policy: number }
  | { type: "veto"; playerId: string }
  | { type: "answerVeto"; playerId: string; agree: boolean }
  | { type: "investigate"; playerId: string; target: string }
  | { type: "specialElection"; playerId: string; target: string }
  | { type: "execute"; playerId: string; target: string }
  | { type: "endPeek"; playerId: string }

/** The actions a client may send. */
export const CLIENT_ACTIONS = ["nominate", "vote", "discard", "enact", "veto", "answerVeto", "investigate", "specialElection", "execute", "endPeek"] as const satisfies readonly Action["type"][]

/**
 * What the engine refuses with an `EngineError`, by code: the shared codes, then the game's own (which the binding lists in `ERROR_CODES`, worded in Sanity). A refusal is a player's mistake; a bug of
 * the game is a plain error.
 */
export const SECRET_HITLER_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 5 to 10 different players
  "GAME_OVER", // the game is over
  "INVALID_ACTION", // malformed: not an action of the game, or a player who is not named
  "INVALID_PHASE", // an action of the game, but not one the round takes now
  "NOT_YOUR_TURN", // the game does not wait for this player for that action (another player's office, or an executed player)
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "UNKNOWN_CARD", // the Policy is not one the player holds
  "INVALID_TARGET", // the player chosen is missing, not at the table, the player themselves, or executed
  "INVALID_CHOICE", // a vote or an answer to the veto that is not true or false
  "TERM_LIMITED", // the Chancellor Candidate named is term-limited (p. 3)
  "ALREADY_VOTED", // the player has voted in this election already: a vote is final
  "ALREADY_INVESTIGATED", // the player chosen was investigated already: nobody is investigated twice (p. 5)
  "VETO_LOCKED", // the veto is not unlocked: fewer than five Fascist Policies are enacted (p. 6)
  "VETO_REFUSED", // the President refused the veto of this session: the Chancellor must enact (p. 6)
] as const
export type SecretHitlerErrorCode = (typeof SECRET_HITLER_ERROR_CODES)[number]

/** The game's own codes, the ones the platform does not word: what the binding's `ERROR_CODES` lists. */
export const OWN_ERROR_CODES = ["TERM_LIMITED", "ALREADY_VOTED", "ALREADY_INVESTIGATED", "VETO_LOCKED", "VETO_REFUSED"] as const satisfies readonly SecretHitlerErrorCode[]

/** A player at the table, as everybody sees them. */
export type PublicSeat = {
  id: string
  /** Executed players have left the game (p. 5). */
  alive: boolean
  /** Term-limited: they cannot be nominated Chancellor at this nomination (pp. 3-4). */
  termLimited: boolean
  /** Investigated already (p. 5): who did it is in `investigations`. */
  investigated: boolean
  /** Known not to be Hitler: elected Chancellor in the danger zone (p. 4), or executed without the game ending (p. 5). */
  notHitler: boolean
  /** Their role, once the game is over (the reading proposed for "What is shown when the game ends"); `null` while it goes on. */
  role: RoleFace | null
}

/** What the viewer holds and knows, for a viewer who sits at the table. */
export type Me = {
  id: string
  /** Their Secret Role card (p. 3). */
  role: RoleFace
  /** Their Party Membership (p. 2). */
  party: Party
  /** The roles the night showed them (p. 3), in seat order: a Fascist sees the other Fascists and Hitler; Hitler sees the Fascist at 5 and 6 players and no one from 7 on; a Liberal sees no one. */
  knows: { playerId: string; role: RoleFace }[]
  /** What their investigations showed them (p. 5): the Party Membership of each player they investigated, in order. */
  investigations: { target: string; party: Party }[]
  /** The Policies in their hands: the three the President draws, the two the Chancellor receives (which the President, who handed them over, sees too). `null` when they hold none. */
  hand: PolicyFace[] | null
  /** The top three Policies of the deck, while they use the Policy Peek (p. 5); `null` otherwise. */
  peek: PolicyFace[] | null
}

/**
 * What everybody sees of the decision the round waits for.
 * - `nominate`: the President names a Chancellor among `eligible`, in seat order.
 * - `vote`: every living player votes; `voted` says who has, never how.
 * - `president`, `chancellor`: the government chooses; `vetoUnlocked` says whether the Chancellor may ask for a veto, `vetoRefused` whether the President refused it in this session.
 * - `veto`: the President answers the Chancellor's veto.
 * - a power: the President chooses among `targets` (none for the Policy Peek).
 * - `over`: `winner` and `how`.
 */
export type PublicPhase =
  | { kind: "nominate"; eligible: string[] }
  | { kind: "vote"; voted: string[] }
  | { kind: "president" }
  | { kind: "chancellor"; vetoUnlocked: boolean; vetoRefused: boolean }
  | { kind: "veto" }
  | { kind: Power; targets: string[] }
  | { kind: "over"; winner: Party; how: Ending }

/** The result of a player: the shared one, with their role, for the board. */
export type SecretHitlerPlayerResult = PlayerResult & { role: RoleKey; party: Party }

/** The results of a finished game: the shared ones, each player's with their role. */
export type SecretHitlerResults = Omit<Results, "players"> & { players: SecretHitlerPlayerResult[] }

export type PlayerView = {
  options: OptionValues
  /** `null` for a spectator, or a player who is not at the table. */
  me: Me | null
  /** In seat order. */
  players: PublicSeat[]
  /** The Presidential Candidate, then President, of the round. */
  president: string
  /** The Chancellor Candidate, then Chancellor, of the round; `null` before the nomination. */
  chancellor: string | null
  /** The ballots of the last election, face up (p. 4), in seat order: `null` for a player who did not vote. `null` before the first election. */
  ballots: { playerId: string; ja: boolean | null }[] | null
  /** The Election Tracker, 0 to 2. */
  tracker: number
  /** The Policies enacted on each track, in order. */
  liberal: PolicyFace[]
  fascist: PolicyFace[]
  /** How many Policies the deck and the discard hold. */
  deck: number
  discard: number
  /** The Fascist track of this table and the power each of its first five spaces grants. */
  track: { key: TrackKey; powers: (Power | null)[] }
  /** Every investigation, in order: who investigated whom (the result is the investigator's, in `me`). */
  investigations: { by: string; target: string }[]
  /** How many of each role the table dealt (p. 2). */
  roleCounts: Record<RoleKey, number>
  phase: PublicPhase
  results: SecretHitlerResults | null
}

/**
 * What happened, as plain data: the client turns it into sentences and animations. A private entry has a `masked` version that holds the fact and never what was seen.
 * - `role`: at setup `player` looked at their role, and the night showed them `knows` (p. 3): only they read either.
 * - `candidate`: `president` is the Presidential Candidate of a new round; `special` when a Special Election put them there (p. 5).
 * - `nominated`: `president` named `chancellor` (p. 4).
 * - `voted`: `player` cast a vote, without what it was (p. 4).
 * - `election`: every vote is revealed, by seat, and the government is `elected` or not (p. 4).
 * - `notHitler` / `hitlerElected`: the new Chancellor in the danger zone is not Hitler, or is and the Fascists win (p. 4).
 * - `tracker`: the Election Tracker stands at `count` (p. 4).
 * - `chaos`: three failures in a row: the top Policy `policy` is enacted with no power, the term limits are forgotten (p. 4).
 * - `drew`: `president` drew three Policies: only they read which.
 * - `handed`: `president` handed the two Policies left to `chancellor`: the two of them read which.
 * - `discarded`: `by` discarded `policy` face down: the President alone reads their own discard; both members of the government read the Chancellor's.
 * - `enacted`: `policy` was enacted by the government (`by` the Chancellor), face up (p. 4).
 * - `vetoAsked`, `vetoAnswered`: the veto (p. 6).
 * - `reshuffled`: the deck was shuffled with the discard into a new deck of `deck` Policies (p. 5).
 * - `power`: `president` must use `power` (p. 5).
 * - `investigated`: `president` investigated `target`: only they read `party`.
 * - `peeked`: `president` looked at the top three Policies: only they read which.
 * - `executed`: `target` was executed; `hitler` says whether they were (p. 5).
 * - `over`: the game is over: `winner`, `how`, the `winners`, and every role revealed.
 */
export type SecretHitlerEvent =
  | { kind: "role"; player: string; role?: RoleFace; knows?: { player: string; role: RoleFace }[] }
  | { kind: "candidate"; president: string; special: boolean }
  | { kind: "nominated"; president: string; chancellor: string }
  | { kind: "voted"; player: string }
  | { kind: "election"; ballots: { player: string; ja: boolean }[]; elected: boolean }
  | { kind: "notHitler"; chancellor: string }
  | { kind: "hitlerElected"; chancellor: string }
  | { kind: "tracker"; count: number }
  | { kind: "chaos"; policy: PolicyFace }
  | { kind: "drew"; president: string; policies?: PolicyFace[] }
  | { kind: "handed"; president: string; chancellor: string; policies?: PolicyFace[] }
  | { kind: "discarded"; by: string; policy?: PolicyFace }
  | { kind: "enacted"; by: string; policy: PolicyFace }
  | { kind: "vetoAsked"; chancellor: string }
  | { kind: "vetoAnswered"; president: string; agree: boolean }
  | { kind: "reshuffled"; deck: number }
  | { kind: "power"; president: string; power: Power }
  | { kind: "investigated"; president: string; target: string; party?: Party }
  | { kind: "specialElection"; president: string; target: string }
  | { kind: "peeked"; president: string; policies?: PolicyFace[] }
  | { kind: "executed"; president: string; target: string; hitler: boolean }
  | { kind: "over"; winner: Party; how: Ending; winners: string[]; roles: { player: string; role: RoleFace }[] }

export type SecretHitlerLogEntry = LogEntry<SecretHitlerEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type SecretHitlerStep = Step<State, SecretHitlerEvent>
