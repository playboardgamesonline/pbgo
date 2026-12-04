import { EngineError, cleanChoice, cleanNumber, noteEvent, seatOf } from "@pbgo/engine-kit"
import { COPIES } from "./catalogue"
import { type Ctx, close, goalReached, handOf, isOver, open, putBack, seatIn, shownNumbers } from "./machine"
import { type Action, CLIENT_ACTIONS, ENDS, type Source, type TrioStep, type State } from "./types"

/**
 * What a player does: one card revealed at a time (leaflet pp. 3–4). The action checks what it is given before it changes anything that stays and throws an
 * `EngineError` (the codes are `TRIO_ERROR_CODES`): `step` works on a copy, so a refusal leaves the state as it was.
 */

/** Where a card is revealed from, read from the fields of the action: a place of the middle or the end of a hand, never both and never neither. */
type From = { place: number } | { seat: number; end: (typeof ENDS)[number] }

/**
 * The source the fields name, checked against the table as the card will be revealed from it: a place is a whole number that is a place of the middle
 * (`INVALID_NUMBER`), with a card lying there (`EMPTY_PLACE`: it was won) face down (`FACE_UP`: revealed in this turn); a hand is a player of the table
 * (`INVALID_ACTION` when it is not named by an id, `INVALID_TARGET` when it is nobody there), at its lowest or its highest end (`INVALID_CHOICE`), with a card
 * in it (`EMPTY_HAND`). A field that is not sent is not given; one that is sent empty is given wrong.
 */
function sourceOf(s: State, fields: { place?: unknown; target?: unknown; end?: unknown }): From {
  const hasPlace = fields.place !== undefined
  const hasTarget = fields.target !== undefined
  if (hasPlace === hasTarget) throw new EngineError("INVALID_ACTION", "Reveal a card of the middle (a place) or the end of a hand (a player and an end)")
  if (hasPlace) {
    const place = cleanNumber(fields.place, { min: 0, max: s.middle.length - 1 })
    if (s.middle[place] === null) {
      if (s.shown.some((shown) => "place" in shown && shown.place === place)) throw new EngineError("FACE_UP", "That card is already face up")
      throw new EngineError("EMPTY_PLACE", "No card lies there any more: it was won in a trio")
    }
    return { place }
  }
  if (typeof fields.target !== "string") throw new EngineError("INVALID_ACTION", "A hand is named by its player's id")
  const seat = seatOf(s.seats, fields.target)
  if (seat < 0) throw new EngineError("INVALID_TARGET", "That player is not at this table")
  const end = cleanChoice(fields.end, ENDS)
  if (handOf(s, seat).length === 0) throw new EngineError("EMPTY_HAND", "That hand holds no card")
  return { seat, end }
}

/** The turn goes to the next seat, clockwise (p. 4; FAQ 1). */
function passTurn(ctx: Ctx): void {
  ctx.s.turn = (ctx.s.turn + 1) % ctx.s.seats.length
}

/**
 * What the card just revealed does (pp. 3–4), in this order: a number that differs from the one before ends the turn at once, and its cards stay face up
 * until the next player's first reveal puts them back (reading 6); the third card of one number is a trio, which the player takes face up in front of them,
 * and the goal is checked (p. 5): reached, the game is over; else the turn ends. With one card, or two of one number, the player reveals another.
 */
function settle(ctx: Ctx, by: string): void {
  const { s } = ctx
  const numbers = shownNumbers(s)
  const number = numbers.at(-1)!
  if (numbers.some((other) => other !== number)) {
    noteEvent(ctx, { kind: "miss", by })
    return passTurn(ctx)
  }
  if (numbers.length < COPIES) return
  s.won[s.turn]!.push(...s.shown.map((shown) => shown.card))
  s.shown = []
  noteEvent(ctx, { kind: "trio", by, number })
  const goal = goalReached(s, s.turn)
  if (goal !== null) return noteEvent(ctx, { kind: "end", winner: by, goal })
  passTurn(ctx)
}

/**
 * `by`, whose turn it is, reveals one card (pp. 3–4): any face-down card of the middle, turned face up in its place (A), or the lowest or the highest card of a
 * hand, their own or another player's, laid face up in front of its owner (B); the player asked is not waited for (reading 10). The cards of a turn that failed
 * go back first (reading 6). A card of a hand leaves it until the turn ends, so the same end asked again reveals the next card (p. 4; FAQ 9).
 */
export function reveal(ctx: Ctx, by: string, fields: { place?: unknown; target?: unknown; end?: unknown }): void {
  const { s } = ctx
  putBack(s)
  const from = sourceOf(s, fields)
  let source: Source
  if ("place" in from) {
    const card = s.middle[from.place]!
    s.middle[from.place] = null
    s.shown.push({ card, place: from.place })
    source = { place: from.place }
  } else {
    const hand = handOf(s, from.seat)
    const card = (from.end === "lowest" ? hand.shift() : hand.pop())!
    s.shown.push({ card, seat: from.seat, end: from.end })
    source = { player: s.seats[from.seat]!, end: from.end }
  }
  noteEvent(ctx, { kind: "reveal", by, from: source })
  settle(ctx, by)
}

function isActionType(type: string): type is Action["type"] {
  return (CLIENT_ACTIONS as readonly string[]).includes(type)
}

/** Checks, in this order: the game is not over; the action is well formed; the player sits at the table; it is their turn; then the card they name. */
export function perform(ctx: Ctx, input: unknown): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  if (seatIn(s, by) !== s.turn) throw new EngineError("NOT_YOUR_TURN", "It is not your turn")
  reveal(ctx, by, raw)
}

/** Plays one action on `state`. Gives the new state and what happened (the events a log is made of). `state` is never touched. Throws an `EngineError` when the action is refused. */
export function step(state: State, action: Action): TrioStep {
  const ctx = open(state)
  perform(ctx, action)
  return close(ctx)
}
