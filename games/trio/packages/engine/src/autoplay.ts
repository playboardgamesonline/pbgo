import { EngineError } from "@pbgo/engine-kit"
import { reveal } from "./actions"
import { COPIES, type CardNumber, NUMBERS } from "./catalogue"
import { type Ctx, close, failed, handOf, isOver, numberOf, open, putBack, shownNumbers, waitingFor } from "./machine"
import { ENDS, type End, type State, type TrioStep } from "./types"

/**
 * Playing for a player who is away: their whole turn at once (one vote for a turn, not one for each card), legal, deterministic, and with what that player
 * knows and no more. A fallback that keeps the table moving, not a player: it remembers nothing of the game (the reading validated with the spec, 4), but it
 * sees what everybody sees when its turn begins, the cards of the turn that has just failed, still on show (reading 6), and it knows its own hand.
 */

/** A card that can be revealed now, as an action names its source, and the card it would reveal. */
type Option = { fields: { place: number } | { target: string; end: End }; card: number }

/**
 * Every card that can be revealed now, in a fixed order: the player's own hand first, then the other hands in seat order, each lowest end then highest (a
 * hand of one card once), then the face-down places of the middle.
 */
function optionsFor(s: State, seat: number): Option[] {
  const hands = s.seats.map((_, i) => (seat + i) % s.seats.length)
  const fromHands = hands.flatMap((i): Option[] => {
    const hand = handOf(s, i)
    const target = s.seats[i]!
    if (hand.length === 0) return []
    const lowest: Option = { fields: { target, end: "lowest" }, card: hand[0]! }
    const highest: Option = { fields: { target, end: "highest" }, card: hand.at(-1)! }
    return hand.length === 1 ? [lowest] : [lowest, highest]
  })
  const fromMiddle = s.middle.flatMap((card, place): Option[] => (card === null ? [] : [{ fields: { place }, card }]))
  return [...fromHands, ...fromMiddle]
}

/** How many cards of `number` the player knows to be in reach in a row: the known cards at the ends of the hands, one after the other, and the known places of the middle. */
function knownInReach(s: State, known: ReadonlyMap<number, CardNumber>, number: CardNumber): number {
  const cards = new Set<number>()
  for (const card of s.middle) if (card !== null && known.get(card) === number) cards.add(card)
  for (const hand of s.hands) {
    for (const end of ENDS) {
      for (const card of end === "lowest" ? hand : [...hand].reverse()) {
        if (known.get(card) !== number) break
        cards.add(card)
      }
    }
  }
  return cards.size
}

/** A seeded guess among `pool`, the stream of the game drawn once. */
function guess(ctx: Ctx, pool: readonly Option[]): Option {
  return pool[Math.floor(ctx.rng() * pool.length)]!
}

/**
 * The card the player reveals next. With nothing on show yet: a card of the number of which they know the most copies in reach (on a tie, one they hold,
 * then the lowest number), else a guess. With a number on show: a card they know to be of that number, else a guess among the cards they do not know to be
 * another number.
 */
function choose(ctx: Ctx, seat: number, known: ReadonlyMap<number, CardNumber>): Option {
  const { s } = ctx
  const options = optionsFor(s, seat)
  const mine = (option: Option) => "target" in option.fields && option.fields.target === s.seats[seat]
  const [onShow] = shownNumbers(s)
  if (onShow === undefined) {
    let best: { number: CardNumber; count: number; mine: boolean } | null = null
    for (const number of NUMBERS) {
      const count = knownInReach(s, known, number)
      if (count === 0) continue
      const held = options.some((option) => mine(option) && known.get(option.card) === number)
      if (best === null || count > best.count || (count === best.count && held && !best.mine)) best = { number, count, mine: held }
    }
    if (best === null) return guess(ctx, options)
    const number = best.number
    return options.find((option) => known.get(option.card) === number)!
  }
  const sure = options.find((option) => known.get(option.card) === onShow)
  if (sure !== undefined) return sure
  const open = options.filter((option) => !known.has(option.card))
  return guess(ctx, open.length > 0 ? open : options)
}

/** Plays the rest of the turn of `playerId`, who is away. `NOT_WAITING` when the game does not wait for them. */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  const seat = s.turn
  // What the player saw when their turn began: the cards of the turn that failed, before they go back (reading 6)
  const known = new Map<number, CardNumber>()
  if (failed(s)) for (const shown of s.shown) known.set(shown.card, numberOf(s, shown.card))
  putBack(s)
  for (let i = 0; i < COPIES && s.turn === seat && !isOver(s); i++) {
    for (const card of handOf(s, seat)) known.set(card, numberOf(s, card))
    reveal(ctx, playerId, choose(ctx, seat, known).fields)
  }
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string): TrioStep {
  const ctx = open(state)
  autoPlay(ctx, playerId)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string): State {
  return autoPlayStep(state, playerId).state
}
