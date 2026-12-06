import { playOn, playUntil, removeFrom } from "@pbgo/engine-kit"
import { autoPlayFor } from "./autoplay"
import type { CardKey } from "./catalogue"
import { type Ctx, close, isOver, keyOf, lineOf, lineTypes, open, typeOf, waitingFor } from "./machine"
import { FLIP_7, isBust, numberValues } from "./scoring"
import type { State } from "./types"

/**
 * The debug panel (`GAME.debug`) and the scenarios of the board's sandbox (`/flip-7-vengeance/preview/play?scenario=<name>`), for development
 * only: Flip 7's `debug.ts` with a command for each card of this game that acts. `turn` and `over` play for the players the game waits for, as an
 * absent player would be; the other commands rig the draw pile or the line of the player whose turn it is, to reach a situation of the board at
 * once. A rigging command only acts between two plays, when a player has to hit or stay, and it moves cards, never makes one up: the card comes
 * from the draw pile, else from the discard pile, and when none is left it changes nothing.
 */

/** Guards against a loop that does not end; a round never needs more than a few hundred steps. */
const TURN_STEPS = 100
const GAME_STEPS = 10_000

/** What the kit's `playUntil` and `playOn` read: who the game waits for and how to play for them (`GAME` is not built yet, it is made of these commands). */
const HOOKS = { isOver, waitingFor, autoPlayFor }

/** Plays on until another player is waited for, or the round is over. */
function finishTurn(state: State): State {
  const [who] = waitingFor(state)
  const rounds = state.rounds.length
  return playUntil(HOOKS, state, (s) => waitingFor(s)[0] !== who || s.rounds.length !== rounds, TURN_STEPS)
}

function finishGame(state: State): State {
  return playOn(HOOKS, state, GAME_STEPS)
}

/** Runs `change` on a copy of the state, for the player whose turn it is, between two plays only. */
function edit(state: State, change: (ctx: Ctx, seat: number) => void): State {
  const ctx = open(state)
  const top = ctx.s.stack.at(-1)
  if (top?.kind === "turn" && !top.acted) change(ctx, top.seat)
  return close(ctx).state
}

/** Takes a card that `wanted` accepts out of the draw pile, else out of the discard pile. Gives its id, or `undefined` when there is none. */
function takeCard(ctx: Ctx, wanted: (id: number) => boolean): number | undefined {
  const { s } = ctx
  for (const pile of [s.deck, s.discard]) {
    const id = pile.find(wanted)
    if (id === undefined) continue
    removeFrom(pile, id)
    return id
  }
  return undefined
}

/** The next card of the draw pile is the first one that `wanted` accepts. */
function putOnTop(ctx: Ctx, wanted: (id: number) => boolean): void {
  const id = takeCard(ctx, wanted)
  if (id !== undefined) ctx.s.deck.unshift(id)
}

/** The next card of the draw pile is one of that face. */
const faceOnTop = (face: CardKey) => (state: State) => edit(state, (ctx) => putOnTop(ctx, (id) => keyOf(ctx.s, id) === face))

/** A plain Number card whose value the line of `seat` does not hold. */
const freshNumber = (ctx: Ctx, seat: number) => {
  const held = new Set(numberValues(lineTypes(ctx.s, seat)))
  return (id: number) => {
    const card = typeOf(ctx.s, id)
    return card.kind === "number" && !held.has(card.value)
  }
}

export const debugCommands: Record<string, (state: State) => State> = {
  /** The current turn is played out. */
  turn: finishTurn,
  /** The game is played to the end. */
  over: finishGame,
  /** The next card is a plain Number card that busts the player of the turn (pp. 1, 3). */
  bustOnTop: (state) =>
    edit(state, (ctx, seat) => {
      const line = lineTypes(ctx.s, seat)
      putOnTop(ctx, (id) => {
        const card = typeOf(ctx.s, id)
        return card.kind === "number" && isBust([...line, card])
      })
    }),
  /** The player of the turn holds six Number cards and the next card is a seventh: a hit is a Flip 7 (pp. 1, 4). */
  flip7: (state) =>
    edit(state, (ctx, seat) => {
      const line = lineOf(ctx.s, seat)
      while (numberValues(lineTypes(ctx.s, seat)).length < FLIP_7 - 1) {
        const id = takeCard(ctx, freshNumber(ctx, seat))
        if (id === undefined) return
        line.push(id)
      }
      putOnTop(ctx, freshNumber(ctx, seat))
    }),
  /** The next card is The Zero (p. 8). */
  zeroOnTop: faceOnTop("zero"),
  /** The next card is the Unlucky 7 (p. 8). */
  unlucky7OnTop: faceOnTop("unlucky-7"),
  /** The next card is the Lucky 13 (p. 9). */
  lucky13OnTop: faceOnTop("lucky-13"),
  /** The next card is a Just One More (p. 10). */
  justOneMoreOnTop: faceOnTop("just-one-more"),
  /** The next card is a Flip Four (pp. 10–11). */
  flipFourOnTop: faceOnTop("flip-four"),
  /** The next card is a Swap (p. 10). */
  swapOnTop: faceOnTop("swap"),
  /** The next card is a Steal (p. 10). */
  stealOnTop: faceOnTop("steal"),
  /** The next card is a Discard (p. 10). */
  discardOnTop: faceOnTop("discard"),
  /** The next card is the ÷2 (p. 12). */
  divideOnTop: faceOnTop("divide-2"),
}
