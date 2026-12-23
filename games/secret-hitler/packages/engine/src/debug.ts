import { step } from "./actions"
import { autoPlayFor } from "./autoplay"
import { HITLER_ZONE, VETO_AT } from "./catalogue"
import { eligibleChancellors, isOver, policyParty, waitingFor } from "./machine"
import type { State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only. Every command plays moves the rules allow, never makes one up, so it leaves a state the rules could have reached; once the game is over it
 * leaves it as it is.
 */

/** Guards against a loop that does not end: a game is a few hundred moves at the most. */
const GAME_STEPS = 2000

/** One move further: the first player the game waits for is played for. */
function playOne(state: State): State {
  const [first] = waitingFor(state)
  return first === undefined ? state : autoPlayFor(state, first)
}

function playWhile(state: State, going: (s: State) => boolean): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s) && going(s); i++) s = playOne(s)
  return s
}

/** Every living player who has not voted votes `ja`. */
function voteAll(state: State, ja: boolean): State {
  let s = state
  for (const playerId of waitingFor(s)) if (s.phase === "vote") s = step(s, { type: "vote", playerId, ja }).state
  return s
}

/** The nomination is made for the President (the first eligible player clockwise) and every vote is Ja!: the government is elected. */
function elect(state: State): State {
  let s = state
  if (isOver(s)) return s
  if (s.phase === "nominate") s = playOne(s)
  return s.phase === "vote" ? voteAll(s, true) : s
}

/** Governments are elected and enact the first Policy they can of `party`, until `done`. */
function enactUntil(state: State, party: "liberal" | "fascist", done: (s: State) => boolean): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s) && !done(s); i++) {
    if (s.phase === "president") {
      // keep a Policy of `party` in the hand when there is one
      const drop = s.hand.find((id) => policyParty(s, id) !== party) ?? s.hand[0]!
      s = step(s, { type: "discard", playerId: s.seats[s.president]!, policy: drop }).state
    } else if (s.phase === "chancellor") {
      const keep = s.hand.find((id) => policyParty(s, id) === party) ?? s.hand[0]!
      s = step(s, { type: "enact", playerId: s.seats[s.chancellor!]!, policy: keep }).state
    } else if (s.phase === "nominate" && eligibleChancellors(s).length > 0) s = elect(s)
    else s = playOne(s)
  }
  return s
}

export const debugCommands: Record<string, (state: State) => State> = {
  /** The first player the game waits for is played for, as an absent player would be. */
  turn: playOne,
  /** The round is played out, as absent players would: the next nomination, or the end. */
  round: (state) => {
    const s = playOne(state)
    return playWhile(s, (one) => one.phase !== "nominate")
  },
  /** The game is played to the end, as absent players would. */
  over: (state) => playWhile(state, () => true),
  /** The government is elected: the nomination is made and every vote is Ja! */
  elect,
  /** Every vote is Nein: the government fails and the Election Tracker advances. */
  fail: (state) => {
    let s = state
    if (s.phase === "nominate") s = playOne(s)
    return s.phase === "vote" ? voteAll(s, false) : s
  },
  /** Governments enact Fascist Policies until three are enacted: the danger zone, where Hitler elected Chancellor wins. */
  dangerZone: (state) => enactUntil(state, "fascist", (s) => s.fascist.length >= HITLER_ZONE),
  /** Governments enact Fascist Policies until five are enacted: the veto is unlocked. */
  vetoUnlocked: (state) => enactUntil(state, "fascist", (s) => s.fascist.length >= VETO_AT),
  /** Governments enact Liberal Policies until four are enacted: the next Liberal Policy wins. */
  liberalLast: (state) => enactUntil(state, "liberal", (s) => s.liberal.length >= 4),
}
