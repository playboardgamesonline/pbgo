import { playerAt } from "@pbgo/engine-kit"
import { step } from "./actions"
import { autoPlayFor, clockwiseTargets, plainestCut } from "./autoplay"
import { ROUNDS, type WireKey, wiresAt } from "./catalogue"
import { close, defusedOf, holderOf, isOver, open, placesOf, roundOf, rowOf, waitingFor, wireKind } from "./machine"
import type { State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only. `turn`, `round` and `over` play for the holder of the wire cutters, as an absent player would be; the other commands rig the table to reach a
 * situation of the board at once. A rig plays cuts the rules allow, or swaps two face-down wires between their places, never makes one up, and leaves a state the rules could have reached (a deal could
 * have laid the wires so; what each player was dealt follows the state). Once the game is over every command leaves it as it is.
 */

/** Guards against a loop that does not end: a game is 32 cuts at the most. */
const GAME_STEPS = 100

/** The game goes one cut further: the holder of the wire cutters is played for. */
function playOne(state: State): State {
  const [first] = waitingFor(state)
  return first === undefined ? state : autoPlayFor(state, first)
}

/** Plays on until the next round is dealt, or the game is over. */
function finishRound(state: State): State {
  const round = roundOf(state)
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s) && roundOf(s) === round; i++) s = playOne(s)
  return s
}

function finishGame(state: State): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s); i++) s = playOne(s)
  return s
}

/** The cuts left before the round ends: one for each player in a round (p. 11). */
function cutsLeft(s: State): number {
  const n = s.seats.length
  return n * roundOf(s) - s.cuts.length
}

/** Whether cutting the wire `id` would end the game (p. 12): the bomb, the last defusing wire to find, or the last cut of the fourth round. */
function endsTheGame(s: State, id: number): boolean {
  const n = s.seats.length
  const kind = wireKind(s, id)
  return kind === "bomb" || (kind === "defusing" && defusedOf(s) + 1 >= wiresAt(n).defusing) || s.cuts.length + 1 >= ROUNDS * n
}

/** A cut of the holder that does not end the game, from the players after them clockwise, the kinds of `prefer` first: the player and the place, or `null` when every cut would end it. */
function harmlessCut(s: State, prefer: readonly WireKey[]): { target: string; position: number } | null {
  for (const kind of prefer)
    for (const seat of clockwiseTargets(s, holderOf(s)))
      for (const place of placesOf(s, seat)) {
        const id = rowOf(s, seat)[place]!
        if (wireKind(s, id) === kind && !endsTheGame(s, id)) return { target: playerAt(s.seats, seat), position: place }
      }
  return null
}

/** Plays cuts that do not end the game, the kinds of `prefer` first, until `done` says so or no such cut is left. */
function playUntil(state: State, done: (s: State) => boolean, prefer: readonly WireKey[]): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s) && !done(s); i++) {
    const next = harmlessCut(s, prefer)
    if (next === null) break
    s = step(s, { type: "cut", playerId: playerAt(s.seats, holderOf(s)), ...next }).state
  }
  return s
}

/**
 * A face-down wire that `wanted` takes lies in the place the next `turn` would cut, swapped with the wire that lay there: it comes from any face-down place, the holder's own row included. Changes nothing
 * when the place holds one already, when none is face down, or once the game is over.
 */
function bring(state: State, wanted: (s: State, id: number) => boolean): State {
  const next = plainestCut(state)
  if (next === null) return state
  const ctx = open(state)
  const { s } = ctx
  const row = rowOf(s, next.seat)
  const here = row[next.place]
  if (here === null || here === undefined || wanted(s, here)) return state
  for (const other of s.wires)
    for (const [place, id] of other.entries()) {
      if (id === null || !wanted(s, id)) continue
      other[place] = here
      row[next.place] = id
      return close(ctx).state
    }
  return state
}

const kindIs = (kind: WireKey) => (s: State, id: number) => wireKind(s, id) === kind

/** A wire whose cut ends the game by the clock only: a safe wire, or a defusing wire when it is not the last one to find. */
const endsByTime = (s: State, id: number) => wireKind(s, id) === "safe" || (wireKind(s, id) === "defusing" && defusedOf(s) + 1 < wiresAt(s.seats.length).defusing)

export const debugCommands: Record<string, (state: State) => State> = {
  /** The holder of the wire cutters cuts, as an absent player would. */
  turn: playOne,
  /** The round is played out: the next one is dealt, or the game ends. */
  round: finishRound,
  /** The game is played to the end. */
  over: finishGame,
  /** The bomb lies in the place the next cut takes (the first face-down wire of the first player after the holder clockwise): pressing it, or `turn`, ends the game for the Moriarty team. */
  bombNext: (state) => bring(state, kindIs("bomb")),
  /** A defusing wire lies in the place the next cut takes. */
  defusingNext: (state) => bring(state, kindIs("defusing")),
  /** One cut is left in the round: the next one deals the next round (or ends the game in the fourth). Safe wires are cut on the way. */
  roundEnd: (state) => playUntil(state, (s) => cutsLeft(s) <= 1, ["safe", "defusing"]),
  /** One defusing wire is left to find, and it lies in the place the next cut takes: the next cut wins the game for the Sherlock team. Defusing wires are cut on the way, then safe ones. */
  lastDefusing: (state) => bring(playUntil(state, (s) => defusedOf(s) >= wiresAt(s.seats.length).defusing - 1, ["defusing", "safe"]), kindIs("defusing")),
  /**
   * The next cut is the last of the fourth round, and the wire in its place ends the game by the clock: a safe wire, or a defusing wire that is not the last to find when no safe one is face down. It ends
   * the game for the Moriarty team. Safe wires are cut on the way, then defusing ones.
   */
  lastCut: (state) => bring(bring(playUntil(state, (s) => s.cuts.length >= ROUNDS * s.seats.length - 1, ["safe", "defusing"]), kindIs("safe")), endsByTime),
}
