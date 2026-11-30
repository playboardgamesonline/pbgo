import { playOn, playUntil } from "@pbgo/engine-kit"
import { autoPlayFor } from "./autoplay"
import { type Ctx, close, handOf, isOver, isRoundOver, open, placesWithSets, setAt, targetOfState, valueOf, waitingFor } from "./machine"
import { standing } from "./moves"
import type { State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only. `turn`, `round`, `over` and `firstOut` play for the player the game waits for, as an absent player
 * would be; the other commands rig the table to reach a situation of the board at once. A rigging command acts only on a turn, for the player whose turn it
 * is, and it moves cards, never makes one up; when it cannot do what it says it changes nothing. Every command leaves a state the rules could have reached.
 */

/** Guards against a loop that does not end; a round never needs more than a few hundred steps, a game a few thousand. */
const ROUND_STEPS = 2_000
const GAME_STEPS = 20_000

/** What the kit's `playUntil` and `playOn` read: who the game waits for and how to play for them (`GAME` is not built yet, it is made of these commands). */
const HOOKS = { isOver, waitingFor, autoPlayFor }

/** The game goes one step further: the player it waits for is played for (a whole turn, or the deal of the next round). */
function playOne(state: State): State {
  const [first] = waitingFor(state)
  return first === undefined ? state : autoPlayFor(state, first)
}

/** Deals the next round when the last one is over, then plays on until `stop` says so, the round is over or the game is. */
function playRound(state: State, stop: (state: State) => boolean = () => false): State {
  const start = isRoundOver(state) && !isOver(state) ? playOne(state) : state
  return playUntil(HOOKS, start, (s) => isRoundOver(s) || stop(s), ROUND_STEPS)
}

/** Runs `change` on a copy of the state, for the player whose turn it is, while a round goes on. */
function edit(state: State, change: (ctx: Ctx, seat: number) => void): State {
  if (isOver(state) || isRoundOver(state)) return state
  const ctx = open(state)
  change(ctx, ctx.s.turn.seat)
  return close(ctx).state
}

/** The card of `seat`'s hand that may be played alone now, the first one in the hand; else its card of the highest value. */
function keeper(ctx: Ctx, seat: number): number {
  const { s } = ctx
  const hand = handOf(s, seat)
  const place = { seat, area: s.turn.area }
  const playable = hand.find((id) => standing(s, 1, valueOf(s, id), place))
  return playable ?? hand.reduce((best, id) => (valueOf(s, id) > valueOf(s, best) ? id : best))
}

export const debugCommands: Record<string, (state: State) => State> = {
  /** The current turn is played out, or the next round dealt. */
  turn: playOne,
  /** The round is played out to its end (a round that is over deals the next one first). */
  round: (state) => playRound(state),
  /** The game is played to its end. */
  over: (state) => playOn(HOOKS, state, GAME_STEPS),
  /** Played on until a player has played the last cards from their hand: at three to five players their set stays on the table for one set of turns. */
  firstOut: (state) => playRound(state, (s) => s.finishers.length > 0),
  /** The player whose turn it is holds one card, one they may play now when there is such a card; the others of their hand go to the discard pile, as if they had been played before. */
  lastCard: (state) =>
    edit(state, (ctx, seat) => {
      const { s } = ctx
      const kept = keeper(ctx, seat)
      const rest = handOf(s, seat).filter((id) => id !== kept)
      s.hands[seat] = [kept]
      s.discard = [...rest, ...s.discard]
    }),
  /**
   * An opponent of the player whose turn it is lays the lowest card of their hand as a set of one that the player can beat with their highest card: the
   * first opponent clockwise with nothing in front of them (an area of theirs that is empty, at two players) and two cards in hand at least. Nothing changes
   * when a set of one lies on the table already, or when no opponent has a card lower than the player's highest.
   */
  beatable: (state) =>
    edit(state, (ctx, seat) => {
      const { s } = ctx
      if (placesWithSets(s).some((place) => setAt(s, place).length === 1)) return
      const n = s.seats.length
      const highest = Math.max(...handOf(s, seat).map((id) => valueOf(s, id)))
      for (let step = 1; step < n; step++) {
        const other = (seat + step) % n
        const hand = handOf(s, other)
        const area = s.areas[other]!.findIndex((set) => set.length === 0)
        if (s.finishers.includes(other) || hand.length < 2 || area < 0) continue
        const lowest = hand.reduce((best, id) => (valueOf(s, id) < valueOf(s, best) ? id : best))
        if (valueOf(s, lowest) >= highest) continue
        s.hands[other] = hand.filter((id) => id !== lowest)
        setAt(s, { seat: other, area }).push(lowest)
        return
      }
    }),
  /** The first seat is one letter token short of winning, or one round at two players: the next tokens it wins end the game. A game that is over is left as it is. */
  nearWin: (state) => {
    if (isOver(state)) return state
    const ctx = open(state)
    ctx.s.won[0] = targetOfState(ctx.s) - 1
    return close(ctx).state
  },
}
