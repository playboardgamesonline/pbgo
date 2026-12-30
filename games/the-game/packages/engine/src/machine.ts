import { type StepContext, openStep } from "@pbgo/engine-kit"
import { type GameEvent, PILES, START, type State, TOTAL, valueOf } from "./types"

export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

export const isOver = (state: State): boolean => state.phase === "over"

/** The hand of the rulebook: 8 cards alone, 7 for two players, 6 from three on, one fewer when the table asks for it */
export const handSize = (players: number, small: boolean): number => (players === 1 ? 8 : players === 2 ? 7 : 6) - (small ? 1 : 0)

/** The number that a pile shows */
export const topOf = (state: Pick<State, "piles">, pile: number): number => {
  const card = state.piles[pile]!.at(-1)
  return card === undefined ? START[PILES[pile]!] : valueOf(card)
}

/** Exactly ten the other way */
export const isJump = (value: number, top: number, pile: number): boolean => value === (PILES[pile] === "up" ? top - 10 : top + 10)

/** Whether `value` goes on `pile` when it shows `top`: further on its way, by any step, or exactly ten back */
export const canPlay = (value: number, top: number, pile: number): boolean => (PILES[pile] === "up" ? value > top : value < top) || isJump(value, top, pile)

/** The only number that goes back on a pile that shows `top` */
export const nextValue = (top: number, pile: number): number => (PILES[pile] === "up" ? top - 10 : top + 10)

/** The piles that `card` goes on, from the numbers they show */
export const playableOn = (card: number, tops: readonly number[]): number[] => tops.flatMap((top, pile) => (canPlay(valueOf(card), top, pile) ? [pile] : []))

const topsOf = (state: State): number[] => PILES.map((_, pile) => topOf(state, pile))

/** The cards the turn going on takes at the least: two, three for experts, one once the draw pile is empty; never more than the player had */
export function neededOf(state: State): number {
  const least = state.deck.length === 0 ? 1 : state.options.expert === true ? 3 : 2
  return Math.min(least, state.laid + state.players[state.turn]!.hand.length)
}

/** Whether the player whose turn it is has a card that goes somewhere */
export function canGoOn(state: State): boolean {
  const tops = topsOf(state)
  return state.players[state.turn]!.hand.some((card) => playableOn(card, tops).length > 0)
}

export const placedOf = (state: State): number => state.piles.reduce((sum, pile) => sum + pile.length, 0)

/** The game waits for whoever plays. Before the first turn anybody may begin, and it is the first seat that is waited for: one player who does not answer never holds the table up */
export function waitingFor(state: State): string[] {
  return isOver(state) ? [] : [state.players[state.phase === "start" ? 0 : state.turn]!.id]
}

export const progress = (state: State): number => (isOver(state) ? 100 : (placedOf(state) / TOTAL) * 100)
