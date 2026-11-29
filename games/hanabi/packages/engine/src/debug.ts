import { playerAt } from "@pbgo/engine-kit"
import { clue, discard, move, play, shift } from "./actions"
import { autoPlayFor } from "./autoplay"
import { COLORS, type Color, type Face, TOP_VALUE, type Value, faceKey } from "./catalogue"
import { type Ctx, canClue, close, colorOf, faceOf, fits, handOf, heightOf, isOver, isTouched, newHeld, open, valueOf, waitingFor } from "./machine"
import type { State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only, and the situations of the board's sandbox (`/hanabi/preview/play?scenario=<name>`). `turn` and `over`
 * play for the player the game waits for, as an absent player would be; the other commands reach a situation of the board at once. A command plays moves by
 * the rules, or moves cards, never makes one up: a card comes from the draw pile, else from a hand that draws the top card in its place, and never from the
 * discard pile. Every command leaves a state the rules could have reached, acts on a game that runs only, and changes nothing when it cannot reach its
 * situation (a card it needs was discarded).
 */

/** Guards against a loop that does not end: a game never needs more than a couple of hundred steps. */
const GAME_STEPS = 1_000

/** The game goes one step further: the player it waits for is played for. */
function playOne(state: State): State {
  const [first] = waitingFor(state)
  return first === undefined ? state : autoPlayFor(state, first)
}

function finishGame(state: State): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s); i++) s = playOne(s)
  return s
}

/** Runs `change` on a copy of a game that runs; `change` says whether it reached its situation, and the state is left as it was when it did not. */
function edit(state: State, change: (ctx: Ctx) => boolean): State {
  if (isOver(state)) return state
  const ctx = open(state)
  return change(ctx) ? close(ctx).state : state
}

/** The player whose turn it is, and the next one. */
function turnOf(ctx: Ctx): { seat: number; by: string; next: number; to: string } {
  const { s } = ctx
  const next = (s.turn + 1) % s.seats.length
  return { seat: s.turn, by: playerAt(s.seats, s.turn), next, to: playerAt(s.seats, next) }
}

/**
 * Takes a card of `face` out of the draw pile, else out of a hand, which draws the top card of the draw pile in its place: never out of the discard pile or a
 * firework. Gives its id, or `null` when none is left where it can be taken.
 */
function takeFace(s: State, face: Face): number | null {
  const inDeck = s.deck.findIndex((id) => faceOf(s, id) === face)
  if (inDeck >= 0) return s.deck.splice(inDeck, 1)[0]!
  for (const hand of s.hands) {
    const at = hand.findIndex((card) => faceOf(s, card.id) === face)
    const top = s.deck[0]
    if (at >= 0 && top !== undefined) {
      const id = hand[at]!.id
      hand[at] = newHeld(s.deck.shift()!)
      return id
    }
  }
  return null
}

/** Lays the cards that the fireworks lack up to `heights` (by colour), from 1 up. False when one of them cannot be taken, or a firework is already higher. */
function layUpTo(s: State, heights: readonly number[]): boolean {
  return COLORS.every((color, i) => {
    const target = heights[i]!
    if (heightOf(s, color) > target) return false
    for (let value = heightOf(s, color) + 1; value <= target; value++) {
      const id = takeFace(s, faceKey(color, value as Value))
      if (id === null) return false
      s.fireworks[i]!.push(id)
    }
    return true
  })
}

/** Puts a card of `face` in the hand of `seat`, in the place of its rightmost card, which goes where the other one was (the draw pile, or another hand). */
function holdFace(s: State, seat: number, face: Face): boolean {
  const hand = handOf(s, seat)
  if (hand.some((card) => faceOf(s, card.id) === face)) return true
  const mine = hand.length - 1
  const inDeck = s.deck.findIndex((id) => faceOf(s, id) === face)
  if (inDeck >= 0) {
    const id = s.deck[inDeck]!
    s.deck[inDeck] = hand[mine]!.id
    hand[mine] = newHeld(id)
    return true
  }
  for (const other of s.hands) {
    if (other === hand) continue
    const at = other.findIndex((card) => faceOf(s, card.id) === face)
    if (at >= 0) {
      const theirs = other[at]!
      other[at] = newHeld(hand[mine]!.id)
      hand[mine] = newHeld(theirs.id)
      return true
    }
  }
  return false
}

/** Four fireworks complete and the fifth up to its 4, the 5 that completes it in the hand of the player of the turn. Gives the fifth colour, or `null`. */
function fiveToPlay(ctx: Ctx): Color | null {
  // the last colour whose firework is not complete yet; a card that was discarded (a 5, both 4s) leaves no way, and nothing changes
  for (const fifth of [...COLORS].reverse()) {
    const trial = structuredClone(ctx.s)
    if (!layUpTo(trial, COLORS.map((color) => (color === fifth ? TOP_VALUE - 1 : TOP_VALUE)))) continue
    if (!holdFace(trial, trial.turn, faceKey(fifth, TOP_VALUE))) continue
    ctx.s = trial
    return fifth
  }
  return null
}

/** Moves the cards at the bottom of the draw pile, as many as asked, face up onto the discard pile, as if they had been discarded. */
function cutDeck(ctx: Ctx, keep: number): boolean {
  const { s } = ctx
  if (s.deck.length <= keep) return false
  while (s.deck.length > keep) s.discard.push(s.deck.pop()!)
  return true
}

export const debugCommands: Record<string, (state: State) => State> = {
  /** The player of the turn is played for: a whole turn. */
  turn: playOne,
  /** The game is played to its end. */
  over: finishGame,
  /** Information is given by the rules, turn after turn, until every hand holds a card it pointed out: the colour of the leftmost card of a hand, then the value of the rightmost card of the next one, and so on. */
  clued: (state) =>
    edit(state, (ctx) => {
      const { s } = ctx
      const told = () => s.hands.every((hand) => hand.some(isTouched))
      let byColor = true
      for (let i = 0; i < s.seats.length * 2 && !isOver(s) && canClue(s) && !told(); i++) {
        const { seat, by, next } = turnOf(ctx)
        // the first hand after the player's that holds no card pointed out; when only theirs is left, the next player, who will tell them in turn
        const target = s.seats.map((_, k) => (seat + 1 + k) % s.seats.length).find((other) => other !== seat && !handOf(s, other).some(isTouched)) ?? next
        const hand = handOf(s, target)
        clue(ctx, by, { target: playerAt(s.seats, target), ...(byColor ? { color: colorOf(s, hand[0]!.id) } : { value: valueOf(s, hand.at(-1)!.id) }) })
        byColor = !byColor
      }
      return told()
    }),
  /** Information is given by the rules until the lid is empty: giving information is refused, the player must discard or play. */
  noClues: (state) =>
    edit(state, (ctx) => {
      const { s } = ctx
      while (canClue(s) && !isOver(s)) {
        const { by, next, to } = turnOf(ctx)
        clue(ctx, by, { target: to, value: valueOf(s, handOf(s, next)[0]!.id) })
      }
      return s.clues === 0
    }),
  /** Cards that fit no firework are played by the rules until two red tokens are in the lid: one more mistake loses the game. */
  oneMistakeLeft: (state) =>
    edit(state, (ctx) => {
      const { s } = ctx
      for (let i = 0; i < GAME_STEPS && s.mistakes < 2 && !isOver(s); i++) {
        const { seat, by, next, to } = turnOf(ctx)
        const misfit = handOf(s, seat).find((card) => !fits(s, card.id))
        if (misfit !== undefined) play(ctx, by, { card: misfit.id })
        else if (canClue(s)) clue(ctx, by, { target: to, value: valueOf(s, handOf(s, next)[0]!.id) })
        else discard(ctx, by, { card: handOf(s, seat).at(-1)!.id })
      }
      return s.mistakes === 2 && !isOver(s)
    }),
  /** Cards that fit no firework are played by the rules until the third red token: the end of a game lost. */
  defeat: (state) =>
    edit(state, (ctx) => {
      const { s } = ctx
      for (let i = 0; i < GAME_STEPS && !isOver(s); i++) {
        const { seat, by, next, to } = turnOf(ctx)
        const misfit = handOf(s, seat).find((card) => !fits(s, card.id))
        if (misfit !== undefined) play(ctx, by, { card: misfit.id })
        else if (canClue(s)) clue(ctx, by, { target: to, value: valueOf(s, handOf(s, next)[0]!.id) })
        else discard(ctx, by, { card: handOf(s, seat).at(-1)!.id })
      }
      return isOver(s)
    }),
  /** The draw pile cut down to one card, the cards cut laid face up on the discard pile: the next card drawn begins the last round. */
  lastCard: (state) => edit(state, (ctx) => cutDeck(ctx, 1)),
  /** The last card drawn by the player before the turn: the draw pile empty, the last round under way, every player to play once more. */
  lastRound: (state) =>
    edit(state, (ctx) => {
      if (ctx.s.turnsLeft !== null || !cutDeck(ctx, 0)) return false
      ctx.s.turnsLeft = ctx.s.seats.length
      return true
    }),
  /** Four fireworks complete and the fifth up to its 4, its 5 in the hand of the player of the turn: one play wins the game at 25. */
  fiveToPlay: (state) => edit(state, (ctx) => fiveToPlay(ctx) !== null),
  /** The five fireworks completed, the last 5 played by the rules: the end of a game won at 25, a resounding victory. */
  perfect: (state) =>
    edit(state, (ctx) => {
      const fifth = fiveToPlay(ctx)
      if (fifth === null) return false
      const { seat, by } = turnOf(ctx)
      const five = handOf(ctx.s, seat).find((card) => faceOf(ctx.s, card.id) === faceKey(fifth, TOP_VALUE))!
      play(ctx, by, { card: five.id })
      return isOver(ctx.s)
    }),
  /** The hand of the player of the turn moved about by its holder: its rightmost card brought to the left end, and the card next to it shifted out of line. */
  rearranged: (state) =>
    edit(state, (ctx) => {
      const { seat } = turnOf(ctx)
      const hand = handOf(ctx.s, seat)
      if (hand.length < 2) return false
      move(ctx, seat, { card: hand.at(-1)!.id, position: 0 })
      shift(ctx, seat, { card: handOf(ctx.s, seat)[1]!.id, shifted: true })
      return true
    }),
}
