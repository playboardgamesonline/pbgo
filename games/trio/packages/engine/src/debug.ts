import { isEngineError } from "@pbgo/engine-kit"
import { reveal } from "./actions"
import { autoPlayFor } from "./autoplay"
import { CATALOGUE, type CardNumber, SEVEN, connectedTo } from "./catalogue"
import { type Ctx, close, endOf, failed, handOf, isOver, numberOf, open, putBack, shownNumbers, sortHand, waitingFor } from "./machine"
import { SPICY } from "./options"
import type { End, State } from "./types"

/**
 * The debug panel (`GAME.debug`), for development only, and the situations of the board's sandbox (`/trio/preview/play?scenario=<name>`). `turn` and `over`
 * play for the player the game waits for, as an absent player would be played for. The other commands reach a situation of the board at once: they reveal
 * cards by the rules, choosing them as a player who sees through the table would (a command sees the numbers, a player does not), and on a game where no trio
 * is won yet they may first deal the cards again into another possible deal, the hands sorted and their sizes kept, which is how they put a situation in reach.
 * Every command leaves a state the rules could have reached, acts on a game that runs only, and changes nothing when it cannot reach its situation.
 */

/** Guards against a loop that does not end: a table of absent players ends in a few hundred turns at the most. */
const GAME_STEPS = 2_000

/** The game goes one turn further: the player it waits for is played for, their whole turn. */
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
  try {
    return change(ctx) ? close(ctx).state : state
  } catch (error) {
    // a card the command meant to reveal was refused by the rules: the situation is out of reach from here
    if (isEngineError(error)) return state
    throw error
  }
}

// --- Dealing the cards again (on a game where no trio is won yet)

/** Where a card lies: a hand (by seat) or a place of the middle. */
type Spot = { seat: number } | { place: number }

/**
 * Whether the deal is still whole: no trio won and no turn under way, so that any other possible deal could have been the one dealt. The cards of a turn that
 * failed go back first, as the next reveal would put them back.
 */
function fresh(ctx: Ctx): boolean {
  putBack(ctx.s)
  return ctx.s.shown.length === 0 && ctx.s.won.every((won) => won.length === 0)
}

function spotOf(s: State, card: number): Spot {
  const seat = s.hands.findIndex((hand) => hand.includes(card))
  if (seat >= 0) return { seat }
  const place = s.middle.indexOf(card)
  if (place < 0) throw new RangeError(`The card ${card} lies in no hand and no place`)
  return { place }
}

/** Two cards swap places, and the hands they go into are sorted again: another possible deal, with the same sizes. */
function swap(s: State, a: number, b: number): void {
  const at = spotOf(s, a)
  const bt = spotOf(s, b)
  const put = (spot: Spot, from: number, to: number) => {
    if ("place" in spot) s.middle[spot.place] = to
    else s.hands[spot.seat] = sortHand(s, handOf(s, spot.seat).map((card) => (card === from ? to : card)))
  }
  put(at, a, b)
  put(bt, b, a)
}

/** The ids of the three cards of a number. */
function copiesOf(s: State, number: CardNumber): number[] {
  return CATALOGUE.flatMap((card, index) => (card === number ? [s.ids[index]!] : []))
}

/**
 * Deals the cards again so that the three cards of each number of `wanted` lie where they are asked for, each in the middle or in the hand of a seat, the
 * numbers placed in their order. A card that already lies where one of them is wanted stays; the others swap with a card of that spot that is not placed yet
 * and is of another number: one that no number of `wanted` asks for if there is one, else a card of a number placed later, which goes to its own spot then.
 * False when a spot has no such card left.
 */
function redeal(s: State, wanted: readonly { number: CardNumber; to: readonly Spot[] }[]): boolean {
  const kept = new Set<number>()
  const asked = new Set(wanted.flatMap(({ number }) => copiesOf(s, number)))
  for (const { number, to } of wanted) {
    const copies = copiesOf(s, number)
    const open = [...to]
    for (const card of copies) {
      const at = spotOf(s, card)
      const i = open.findIndex((spot) => ("place" in spot ? "place" in at : "seat" in at && spot.seat === at.seat))
      if (i >= 0) {
        open.splice(i, 1)
        kept.add(card)
      }
    }
    for (const spot of open) {
      const card = copies.find((copy) => !kept.has(copy))
      const pool = ("place" in spot ? s.middle.filter((id): id is number => id !== null) : handOf(s, spot.seat)).filter((id) => !kept.has(id) && !copies.includes(id))
      const other = pool.find((id) => !asked.has(id)) ?? pool[0]
      if (card === undefined || other === undefined) return false
      swap(s, card, other)
      kept.add(card)
    }
  }
  return true
}

/** The table plays the Simple mode, or the Spicy one: a mode is chosen before the game, so a command sets it only while the deal is whole. */
function setMode(s: State, spicy: boolean): void {
  s.options = { ...s.options, [SPICY]: spicy }
}

// --- Revealing by the rules, seeing through the table

/** A card that can be revealed, as an action names its source. */
type Fields = { place: number } | { target: string; end: End }

/**
 * Every card that can be revealed now, with its id: the face-down places of the middle, then the hands in seat order, lowest end then highest. The cards of a
 * turn that failed go back first, as the next reveal would put them back.
 */
function reachable(s: State): { fields: Fields; card: number }[] {
  putBack(s)
  const places = s.middle.flatMap((card, place) => (card === null ? [] : [{ fields: { place } as Fields, card }]))
  const ends = s.seats.flatMap((target, seat) =>
    (["lowest", "highest"] as const).flatMap((end) => {
      const card = endOf(handOf(s, seat), end)
      return card === undefined ? [] : [{ fields: { target, end } as Fields, card }]
    }),
  )
  return [...places, ...ends]
}

/** The player of the turn reveals a card of `number` in reach, the middle first. False when none is. */
function revealNumber(ctx: Ctx, number: CardNumber): boolean {
  const option = reachable(ctx.s).find((each) => numberOf(ctx.s, each.card) === number)
  if (option === undefined) return false
  reveal(ctx, ctx.s.seats[ctx.s.turn]!, option.fields)
  return true
}

/** The player of the turn takes the trio of `number`, its three cards in reach one after the other. False when they are not. */
function takeTrio(ctx: Ctx, number: CardNumber): boolean {
  const seat = ctx.s.turn
  for (let i = 0; i < 3; i++) if (!revealNumber(ctx, number)) return false
  return ctx.s.turn !== seat || isOver(ctx.s)
}

/**
 * The player of the turn reveals a card, then a card of another number: their turn ends, and its two cards stay on show until the next player begins (reading
 * 6). `first` and `second` say which cards in reach are wanted, when they can be had (by default the first in reach: a card of the middle). False when it
 * cannot be done.
 */
function missTurn(ctx: Ctx, prefer: { first?: (fields: Fields) => boolean; second?: (fields: Fields) => boolean } = {}): boolean {
  const seat = ctx.s.turn
  const by = ctx.s.seats[seat]!
  const options = reachable(ctx.s)
  const opening = options.find((option) => prefer.first?.(option.fields) ?? true) ?? options[0]
  if (opening === undefined) return false
  const number = numberOf(ctx.s, opening.card)
  reveal(ctx, by, opening.fields)
  const others = reachable(ctx.s).filter((option) => numberOf(ctx.s, option.card) !== number)
  const second = others.find((option) => prefer.second?.(option.fields) ?? true) ?? others[0]
  if (second === undefined) return false
  reveal(ctx, by, second.fields)
  return ctx.s.turn !== seat && failed(ctx.s)
}

/** The other players' turns go by, each ending on two different numbers, until it is the turn of `seat` again. */
function othersMiss(ctx: Ctx, seat: number): boolean {
  for (let i = 0; i < ctx.s.seats.length && ctx.s.turn !== seat; i++) if (!missTurn(ctx)) return false
  return ctx.s.turn === seat
}

/** The seats in the order they play, from the player of the turn. */
function order(s: State): number[] {
  return s.seats.map((_, i) => (s.turn + i) % s.seats.length)
}

// --- The situations

/** The start of a turn: the cards of a turn that failed back in place, and nothing on show. */
function turnBegins(ctx: Ctx): boolean {
  putBack(ctx.s)
  return ctx.s.shown.length === 0
}

/**
 * A number other than the 7 at the end of a hand, with a second card of it face down in the middle: found as the cards lie, or, on a whole deal, put there by
 * moving a card of that number from another hand into the middle. The end of the hand is named as an action names it.
 */
function pairInReach(ctx: Ctx): { number: CardNumber; end: Fields } | null {
  const { s } = ctx
  const ends = reachable(s).filter((option) => "target" in option.fields)
  const inMiddle = (number: CardNumber) => s.middle.some((card) => card !== null && numberOf(s, card) === number)
  const found = ends.find((option) => numberOf(s, option.card) !== SEVEN && inMiddle(numberOf(s, option.card)))
  if (found !== undefined) return { number: numberOf(s, found.card), end: found.fields }
  if (!fresh(ctx)) return null
  // the next players' ends first: a card of the same number that lies in another hand goes into the middle, the end of the hand staying as it is
  for (const seat of order(s).slice(1)) {
    for (const end of ["lowest", "highest"] as const) {
      const card = endOf(handOf(s, seat), end)
      if (card === undefined || numberOf(s, card) === SEVEN) continue
      const number = numberOf(s, card)
      const other = copiesOf(s, number).find((copy) => !handOf(s, seat).includes(copy))
      const middle = s.middle.find((id): id is number => id !== null && numberOf(s, id) !== number)
      if (other === undefined || middle === undefined) continue
      swap(s, other, middle)
      return { number, end: { target: s.seats[seat]!, end } }
    }
  }
  return null
}

/** Two cards of one number on show, one from the middle and one from the end of a hand, the third still to find. */
function pair(ctx: Ctx): boolean {
  const { s } = ctx
  if (!turnBegins(ctx)) return false
  const found = pairInReach(ctx)
  if (found === null || !revealNumber(ctx, found.number)) return false
  reveal(ctx, s.seats[s.turn]!, found.end)
  return shownNumbers(s).length === 2 && !failed(s)
}

/** A turn that has just ended on two different numbers: a card of the middle, then an end of the next player's hand of another number, its two cards on show. */
function missed(ctx: Ctx): boolean {
  const { s } = ctx
  if (!turnBegins(ctx)) return false
  const next = s.seats[(s.turn + 1) % s.seats.length]!
  return missTurn(ctx, { first: (fields) => "place" in fields, second: (fields) => "target" in fields && fields.target === next })
}

/** A pair, then a card of another number: the turn ended on its third card, its three cards on show. */
function missedThird(ctx: Ctx): boolean {
  const { s } = ctx
  if (!pair(ctx)) return false
  const [number] = shownNumbers(s)
  const other = reachable(s).find((option) => numberOf(s, option.card) !== number)
  if (other === undefined) return false
  reveal(ctx, s.seats[s.turn]!, other.fields)
  return failed(s) && s.shown.length === 3
}

/**
 * Every player wins one trio by the rules, in turn: the first player the 1s from the middle, each next one the next number from the low end of their own hand
 * (the smaller numbers all lie elsewhere, so it is their lowest). Never the 7s, so nobody wins in either mode: a game well under way.
 */
function trios(ctx: Ctx): boolean {
  const { s } = ctx
  if (!fresh(ctx)) return false
  const seats = order(s)
  const numbers = seats.map((_, i) => (i + 1) as CardNumber)
  const wanted = numbers.map((number, i) => ({ number, to: (i === 0 ? [{ place: 0 }, { place: 1 }, { place: 2 }] : [0, 1, 2].map(() => ({ seat: seats[i]! }))) as Spot[] }))
  if (!redeal(s, wanted)) return false
  for (const number of numbers) if (!takeTrio(ctx, number)) return false
  return s.won.every((won) => won.length === 3) && !isOver(s)
}

/**
 * The player of the turn has no card left and still plays: their hand was dealt as whole trios of the smallest numbers (what does not fit of the last one in
 * the middle), which they and the next players took in turn; the turns of the others then went by, each ending on two different numbers.
 */
function emptyHand(ctx: Ctx): boolean {
  const { s } = ctx
  if (!fresh(ctx)) return false
  const empty = s.turn
  const size = handOf(s, empty).length
  const numbers = Array.from({ length: Math.ceil(size / 3) }, (_, i) => (i + 1) as CardNumber)
  const wanted = numbers.map((number, i) => {
    const inHand = Math.min(3, size - 3 * i)
    return { number, to: [...Array.from({ length: inHand }, (): Spot => ({ seat: empty })), ...Array.from({ length: 3 - inHand }, (_, k): Spot => ({ place: k }))] }
  })
  if (!redeal(s, wanted)) return false
  for (const number of numbers) if (!takeTrio(ctx, number)) return false
  return othersMiss(ctx, empty) && handOf(s, empty).length === 0 && !isOver(s)
}

/**
 * Simple: the player of the turn has won two trios, the 1s from their own hand and the 2s from the middle, and the three 3s are in reach, one face down in the
 * middle, one at the low end of the next player's hand and one at the low end of their own.
 */
function oneToWin(ctx: Ctx): boolean {
  const { s } = ctx
  if (!fresh(ctx)) return false
  setMode(s, false)
  const [me, next] = order(s) as [number, number]
  const wanted: { number: CardNumber; to: Spot[] }[] = [
    { number: 1, to: [{ seat: me }, { seat: me }, { seat: me }] },
    { number: 2, to: [{ place: 0 }, { place: 1 }, { place: 2 }] },
    { number: 3, to: [{ place: 3 }, { seat: next }, { seat: me }] },
  ]
  if (!redeal(s, wanted)) return false
  if (!takeTrio(ctx, 1) || !othersMiss(ctx, me)) return false
  if (!takeTrio(ctx, 2) || !othersMiss(ctx, me)) return false
  return s.won[me]!.length === 6 && !isOver(s)
}

/** Simple, the game won with three trios: `oneToWin`, then the 3s. */
function threeTrios(ctx: Ctx): boolean {
  return oneToWin(ctx) && takeTrio(ctx, 3) && isOver(ctx.s)
}

/** The game won with the 7 trio, in the table's mode: the three 7s dealt into the middle, then revealed by the player of the turn. */
function sevens(ctx: Ctx): boolean {
  const { s } = ctx
  if (!fresh(ctx)) return false
  if (!redeal(s, [{ number: SEVEN, to: [{ place: 0 }, { place: 1 }, { place: 2 }] }])) return false
  return takeTrio(ctx, SEVEN) && isOver(s)
}

/** The Spicy mode on, the same deal, nothing won yet. */
function spicy(ctx: Ctx): boolean {
  if (!fresh(ctx)) return false
  setMode(ctx.s, true)
  return true
}

/** The trio the Spicy scenarios win first, and the number connected to it that wins the game: the 2 and the 5, the leaflet's own example (p. 1). */
const FIRST: CardNumber = 2
const SECOND: CardNumber = connectedTo(FIRST)[0]!

/** Spicy: the player of the turn holds the trio of 2s and the three 5s, connected to it, lie face down in the middle. */
function connectedToWin(ctx: Ctx): boolean {
  const { s } = ctx
  if (!fresh(ctx)) return false
  setMode(s, true)
  const me = s.turn
  const wanted = [
    { number: FIRST, to: [{ place: 0 }, { place: 1 }, { place: 2 }] },
    { number: SECOND, to: [{ place: 3 }, { place: 4 }, { place: 5 }] },
  ]
  if (!redeal(s, wanted)) return false
  if (!takeTrio(ctx, FIRST) || !othersMiss(ctx, me)) return false
  return s.won[me]!.length === 3 && !isOver(s)
}

/** Spicy, the game won with two connected trios: `connectedToWin`, then the 5s. */
function connected(ctx: Ctx): boolean {
  return connectedToWin(ctx) && takeTrio(ctx, SECOND) && isOver(ctx.s)
}

/** A command that reaches a situation, as a function of a state. */
const scenario = (reach: (ctx: Ctx) => boolean) => (state: State) => edit(state, reach)

export const debugCommands: Record<string, (state: State) => State> = {
  /** The player of the turn is played for: their whole turn. */
  turn: playOne,
  /** The game is played to its end. */
  over: finishGame,
  /** Two cards of one number on show, one from the middle and one from the end of a hand, the third still to find. */
  pair: scenario(pair),
  /** A turn that has just ended on two different numbers, its two cards on show until the next player begins. */
  missed: scenario(missed),
  /** A pair, then a card of another number: the turn ended on its third card. */
  missedThird: scenario(missedThird),
  /** Every player has won one trio, none of them the 7s: a game well under way. */
  trios: scenario(trios),
  /** The player of the turn has no card left and still plays. */
  emptyHand: scenario(emptyHand),
  /** Simple: the player of the turn has won two trios, and the three cards of a third number are in reach. */
  oneToWin: scenario(oneToWin),
  /** Simple: the game won with three trios. */
  threeTrios: scenario(threeTrios),
  /** The game won with the 7 trio. */
  sevens: scenario(sevens),
  /** The Spicy mode on, the same deal, nothing won yet. */
  spicy: scenario(spicy),
  /** Spicy: the player of the turn holds a trio, and the three cards of a number connected to it are in reach. */
  connectedToWin: scenario(connectedToWin),
  /** Spicy: the game won with two connected trios. */
  connected: scenario(connected),
}
