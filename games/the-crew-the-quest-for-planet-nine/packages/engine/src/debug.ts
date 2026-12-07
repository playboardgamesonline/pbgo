import { type Rng, breakDeadline, createRng } from "@pbgo/engine-kit"
import { step } from "./actions"
import { OPENING } from "./attempt"
import { autoPlayFor } from "./autoplay"
import { decidersOf } from "./decisions"
import { verdictOf } from "./judge"
import { actorOf, nextToPlayOf, playableOf } from "./machine"
import { communicableOf, windowOpen } from "./radio"
import { isLost, isOver, waitingFor } from "./turns"
import type { State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only, and the situations of the board's sandbox (`/the-crew-the-quest-for-planet-nine/preview/play?scenario=<name>`). Every command plays moves by the
 * rules: the plain moves of an absent player (`autoPlayFor`), and for `lost` cards drawn among the legal ones from a seeded stream; none moves a card by hand. A command acts on the attempt going on, or on
 * the next one when it is lost (dealt by its commander, or by the clock during the break), leaves a state the rules could have reached, and changes nothing when it cannot reach its situation or the
 * mission is completed. Its moves carry no time: an attempt a command loses waits for its commander's deal, with no break.
 */

/** Guards against a loop that does not end: an attempt is a few hundred moves at most (its opening, 13 tricks and the window before each). */
const ATTEMPT_MOVES = 1_000

/** The attempts `over` plays before it gives up on a mission that the plain moves do not complete. */
const MISSION_ATTEMPTS = 100

/** The runs `lost` tries, each with its own stream of legal cards, before it gives up. */
const LOST_RUNS = 20

/** One move: the first player the game waits for is played for, as an absent player is; while the clock of a break runs, the clock deals the next attempt. */
function playOne(state: State): State {
  if (isOver(state)) return state
  const [first] = waitingFor(state)
  if (first !== undefined) return autoPlayFor(state, first)
  const due = breakDeadline(state.break)
  return due ? step(state, due.action).state : state
}

/** Plays `move` after `move` until `stop` says so or the mission is completed, `max` moves at most. */
function playUntil(state: State, stop: (s: State) => boolean, max = ATTEMPT_MOVES, move: (s: State) => State = playOne): State {
  let s = state
  for (let moves = 0; moves < max && !isOver(s) && !stop(s); moves++) {
    const next = move(s)
    if (next === s) break
    s = next
  }
  return s
}

/** The attempt going on: a lost one is followed by the next, dealt. */
const going = (state: State): State => (isLost(state) ? playOne(state) : state)

/** The first seat, in seat order, that may communicate now. */
const speakerOf = (s: State): number | undefined => s.seats.map((_, seat) => seat).find((seat) => communicableOf(s, seat).length > 0)

/** A move as `playOne` plays it, but a card played to a trick is drawn among the legal ones from `rng`. */
function cardFrom(rng: Rng): (s: State) => State {
  return (s) => {
    const member = s.phase === "tricks" && verdictOf(s) === null && !windowOpen(s) ? nextToPlayOf(s) : undefined
    if (member === undefined) return playOne(s)
    const cards = playableOf(s, member)
    return step(s, { type: "play", playerId: s.seats[actorOf(s, member)]!, card: cards[Math.floor(rng() * cards.length)]! }).state
  }
}

export const debugCommands: Record<string, (state: State) => State> = {
  /** The game goes one move further: the first player it waits for is played for, or the clock deals the next attempt at the end of a break. */
  turn: playOne,
  /** The mission played to its end, attempt after attempt, as absent players play it: unchanged when the plain moves do not complete it in a hundred attempts. */
  over: (state) => {
    const end = playUntil(state, (s) => s.attempt > state.attempt + MISSION_ATTEMPTS, (MISSION_ATTEMPTS + 1) * ATTEMPT_MOVES)
    return isOver(end) ? end : state
  },
  /** The opening of the attempt played to its first trick (JARVIS seated, the tasks given out, the crew's decisions): the window before the first trick waits, or its lead. */
  opening: (state) => (isOver(state) ? state : playUntil(going(state), (s) => s.phase === "tricks")),
  /** The trick going on played to its end, the opening first when it is not over. */
  trick: (state) => {
    if (isOver(state)) return state
    const start = going(state)
    return playUntil(start, (s) => s.tricks.length > start.tricks.length)
  },
  /** The attempt played until it is lost, its cards drawn among the legal ones: unchanged when it is lost already, or when none of twenty runs loses it. */
  lost: (state) => {
    if (isOver(state) || isLost(state)) return state
    for (let run = 1; run <= LOST_RUNS; run++) {
      const end = playUntil(state, (s) => verdictOf(s) !== null, ATTEMPT_MOVES, cardFrom(createRng(run)))
      if (isLost(end)) return end
    }
    return state
  },
  /** The first player who may communicate does, with the first card they may, the game played up to the window where one may: unchanged when nobody may before the attempt ends. */
  communicate: (state) => {
    if (isOver(state)) return state
    const ready = playUntil(going(state), (s) => speakerOf(s) !== undefined || verdictOf(s) !== null)
    const seat = speakerOf(ready)
    if (seat === undefined) return state
    return step(ready, { type: "communicate", playerId: ready.seats[seat]!, card: communicableOf(ready, seat)[0]!.card }).state
  },
  /**
   * The distress signal sent (or its pass agreed again in a later attempt): the opening played up to it, the left side proposed by the first player the decision waits for and accepted by the others; the
   * pass then waits for a card of each player. Unchanged once the attempt is past the distress signal.
   */
  distress: (state) => {
    if (isOver(state)) return state
    const start = going(state)
    if (OPENING.indexOf(start.phase) > OPENING.indexOf("distress")) return state
    let s = playUntil(start, (t) => t.phase === "distress")
    if (s.phase !== "distress") return state
    if (!s.proposal) s = step(s, { type: "propose", playerId: s.seats[decidersOf(s)[0]!]!, side: "left" }).state
    return playUntil(s, (t) => t.phase !== "distress")
  },
}
