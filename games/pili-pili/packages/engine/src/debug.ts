import { playOn, playUntil } from "@pbgo/engine-kit"
import { autoPlayFor } from "./autoplay"
import { CATALOGUE, JOKER } from "./catalogue"
import { type Ctx, close, isOver, nextBettorOf, nextDealerOf, nextToPlayOf, open, sortHand, totalsOf, waitingFor } from "./machine"
import { MISSION_KEYS, type MissionKey } from "./missions"
import { dealRound } from "./round"
import type { State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only, and the situations of the board's sandbox (`/pili-pili/preview/play?scenario=<name>`).
 * - `turn`, `bets`, `trick`, `round`, `over` and `closeToEnd` play for the players the game waits for, as an absent player would be.
 * - One command for each kind of mission deals the round going on again with a Mission card of that kind (the next round, between two rounds), whatever the table's option: `forehead`, `blind`, `swap`…, and
 *   `noMission` deals it with none. The sandbox opens on round 1, so `?scenario=blind` is a table that starts blind.
 * - `jokerInHand` gives the Joker to the player who bets or plays next.
 * A command plays by the rules or moves cards without making one up, and leaves a state the rules could have reached; a game that is over is left as it is.
 */

/** Guards against a loop that does not end: a round is a few hundred steps at most, a game a few thousand. */
const ROUND_STEPS = 2_000
const GAME_STEPS = 20_000

/** What the kit's `playUntil` and `playOn` read (`GAME` is not built yet, it is made of these commands). */
const HOOKS = { isOver, waitingFor, autoPlayFor }

/** The game goes one step further: the first player it waits for is played for. */
function playOne(state: State): State {
  const [first] = waitingFor(state)
  return first === undefined ? state : autoPlayFor(state, first)
}

/** Every bet still open is made, as an absent player bets. */
const finishBets = (state: State): State => playUntil(HOOKS, state, (s) => s.stage !== "bet", ROUND_STEPS)

/** Plays on until `stop` says so, the round is scored or the game is over. */
const playRound = (state: State, stop: (s: State) => boolean): State => playUntil(HOOKS, state, (s) => stop(s) || s.stage === "scored", ROUND_STEPS)

/** The round going on dealt again with the Mission card `key` (`null`: none); between two rounds, the next round. */
function dealWith(key: MissionKey | null) {
  return (state: State): State => {
    if (isOver(state)) return state
    const ctx = open(state)
    const { s } = ctx
    const forced = key === null ? null : MISSION_KEYS.indexOf(key)
    if (s.stage === "scored") dealRound(ctx, s.round + 1, nextDealerOf(s), undefined, forced)
    else dealRound(ctx, s.round, s.dealer, undefined, forced)
    return close(ctx).state
  }
}

/** Gives the Joker to the player in `seat`, in exchange for their first card, from the cards set aside or another hand; nothing when it was played this round. */
function giveJoker(ctx: Ctx, seat: number): boolean {
  const { s } = ctx
  const joker = s.ids[CATALOGUE.indexOf(JOKER)]!
  const hand = s.hands[seat]!
  if (hand.includes(joker)) return true
  const spare = hand[0]
  if (spare === undefined) return false
  for (const pile of [s.deck, ...s.hands]) {
    const at = pile.indexOf(joker)
    if (at < 0) continue
    pile[at] = spare
    hand[0] = joker
    for (const [other, held] of s.hands.entries()) s.hands[other] = sortHand(s, held)
    return true
  }
  return false
}

/** The scenarios of the missions, by kind: one Mission card of each kind (the one with the fewest cards where there are two). */
const MISSION_SCENARIOS: Record<string, MissionKey | null> = {
  passOne: "pass-1-cw-3",
  passTwo: "pass-2-ccw-4",
  passThree: "pass-3-cw-5",
  passHand: "pass-hand-ccw-3",
  noBetOne: "no-bet-1",
  noBetZero: "no-bet-0",
  forehead: "forehead-2",
  oneMoreCard: "one-more-2",
  faceUp: "face-up-4",
  betKept: "bet-kept-3",
  together: "together-4",
  reversed: "reversed-6",
  threeSeconds: "three-seconds-5",
  firstAndLast: "first-last-4",
  blind: "blind-3",
  noCopy: "no-copy-4",
  partner: "partner-3",
  highestOrLowest: "high-low-5",
  hotNumbers: "hot-3-8",
  swap: "swap-5",
  noMission: null,
}

export const debugCommands: Record<string, (state: State) => State> = {
  /** One move of the first player waited for. */
  turn: playOne,
  /** Every bet made. */
  bets: finishBets,
  /** The trick going on played to its end, the steps before it first. */
  trick: (state) => {
    const taken = state.taken.length
    return playRound(state, (s) => s.taken.length > taken)
  },
  /** The round played to its score; a round that is scored deals the next one first. */
  round: (state) => playRound(state.stage === "scored" ? playOne(state) : state, () => false),
  /** The game played to its end. */
  over: (state) => playOn(HOOKS, state, GAME_STEPS),
  /** Played on to the bets of a round where a player has 4 Pilis or more: the end is near. */
  closeToEnd: (state) => playUntil(HOOKS, state, (s) => s.stage === "bet" && Math.max(...totalsOf(s)) >= 4, GAME_STEPS),
  /** The player who bets next, or plays next, is given the Joker. */
  jokerInHand: (state) => {
    if (isOver(state) || (state.stage !== "bet" && state.stage !== "play")) return state
    const ctx = open(state)
    const seat = state.stage === "bet" ? nextBettorOf(ctx.s) : nextToPlayOf(ctx.s)
    if (seat === undefined || Object.keys(ctx.s.together).length > 0) return state
    return giveJoker(ctx, seat) ? close(ctx).state : state
  },
  ...Object.fromEntries(Object.entries(MISSION_SCENARIOS).map(([name, key]) => [name, dealWith(key)])),
}
