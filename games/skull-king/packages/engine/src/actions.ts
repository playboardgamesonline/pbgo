import { EngineError, type PlayerAction, isNextRound, startBreak, allSubmitted, cleanChoice, cleanNumber, noteEvent, playerAt, seatOf, submit } from "@pbgo/engine-kit"
import { type Ctx, cardsOf, close, firstLeaderOf, isOver, isScored, nextToPlayOf, open, playableOf, stageOf, typeOf } from "./machine"
import { DECLARATIONS } from "./scoring"
import { dealRound, place, run, showBids } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type SkullKingStep, type State } from "./types"

/**
 * What a player does, one function per action. Every one of them checks what it is given before it changes anything and throws an `EngineError` (the codes are `SKULL_KING_ERROR_CODES`): `step` works on a
 * copy, so a refusal leaves the state as it was.
 */

/**
 * `seat` bids `amount` tricks while the bids are open (p. 6): a whole number from 0 to the cards dealt to each hand (reading 3). A player who has bid may bid again until the last bid is in (reading 9); the
 * last one in shows every bid at once, and the first trick waits for its leader.
 */
export function bid(ctx: Ctx, seat: number, amount: unknown): void {
  const { s } = ctx
  if (amount === undefined) throw new EngineError("INVALID_ACTION", "A bid says how many tricks")
  const value = cleanNumber(amount, { min: 0, max: cardsOf(s) })
  const by = playerAt(s.seats, seat)
  s.bids = submit(s.bids, by, value)
  noteEvent(ctx, { kind: "bid", by, amount: value }, { to: [by], masked: { kind: "bid", by } })
  if (allSubmitted(s.bids)) showBids(ctx)
}

/**
 * `seat` plays the card `card` of their hand on their turn (p. 7), a card the rules let them play (pp. 7–8), the Tigress declared a Pirate or an Escape (`as`, p. 10); then the game plays on until it needs a
 * player. `as` is read for the Tigress only.
 */
export function playCard(ctx: Ctx, seat: number, card: unknown, as?: unknown): void {
  const { s } = ctx
  if (nextToPlayOf(s) !== seat) throw new EngineError("NOT_YOUR_TURN", "It is not your turn to play")
  if (typeof card !== "number") throw new EngineError("INVALID_ACTION", "A card is named by its id")
  if (!s.hands[seat]!.includes(card)) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  if (!playableOf(s, seat).includes(card)) throw new EngineError("MUST_FOLLOW_SUIT", "You hold the lead suit: follow it, or play a special card")
  const type = typeOf(s, card)
  if (type.kind === "special" && type.role === "tigress") place(ctx, { seat, card, as: cleanChoice(as, DECLARATIONS) })
  else place(ctx, { seat, card })
  run(ctx)
}

/** Between two rounds, the next dealer, the player who led the round that ended, deals the next one (p. 11). */
export function dealNext(ctx: Ctx, seat: number): void {
  const { s } = ctx
  const dealer = firstLeaderOf(s)
  if (s.break || seat !== dealer) throw new EngineError("NOT_YOUR_TURN", "Another player deals the next round")
  dealRound(ctx, s.round + 1, dealer)
}

/** The break is over: the clock deals the next round, in the name of the next dealer. */
function nextRound(ctx: Ctx): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (stageOf(s) !== "between") throw new EngineError("INVALID_PHASE", "The round is not over")
  dealRound(ctx, s.round + 1, firstLeaderOf(s))
}

/**
 * A step that ended a round at the time `at` starts the clock of the break: the count the board plays, then the time to read it (`startBreak`). Nothing when the game is over, when the time is not known, and for a break that runs already.
 */
export function rest(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  if (s.break || stageOf(s) !== "between") return
  const timer = startBreak(at, COUNT_SECONDS)
  if (timer) s.break = timer
}

function isActionType(type: string): type is Action["type"] {
  return (CLIENT_ACTIONS as readonly string[]).includes(type)
}

/**
 * Checks, in this order: the game is not over; the action is well formed; the player sits at the table; the stage takes the action; the move is theirs; then the action's own rules.
 */
export function perform(ctx: Ctx, input: unknown): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  const seat = seatOf(s.seats, by)
  if (seat < 0) throw new EngineError("UNKNOWN_PLAYER", "You are not at the table")
  const stage = stageOf(s)
  switch (type) {
    case "bid":
      if (stage !== "bid") throw new EngineError("INVALID_PHASE", "The bids are not open")
      bid(ctx, seat, raw.amount)
      return
    case "play":
      if (stage !== "play") throw new EngineError("INVALID_PHASE", "No trick is being played")
      playCard(ctx, seat, raw.card, raw.as)
      return
    case "deal":
      if (stage !== "between") throw new EngineError("INVALID_PHASE", "The round is not over")
      dealNext(ctx, seat)
      return
  }
}

/** Plays one action on `state`. Gives the new state and what happened (the events a log is made of). `state` is never touched. Throws an `EngineError` when the action is refused. */
export function step(state: State, action: Action): SkullKingStep {
  const ctx = open(state)
  // What a client sends is not checked yet: `perform` refuses what is not an action
  const sent = action as PlayerAction | null
  if (typeof sent === "object" && sent !== null && isNextRound(sent)) nextRound(ctx)
  else perform(ctx, action)
  rest(ctx, typeof sent === "object" && sent !== null ? sent.at : undefined)
  return close(ctx)
}

/**
 * A card played may be taken back while the round goes on, unless Graybeard's ghost turned a card over after it. A bid is not taken back: it can be made again until the last one is in, which shows them all.
 */
export function takeBack(before: State, action: Action, after: State): boolean {
  return action.type === "play" && !isScored(after) && after.ghost.length === before.ghost.length
}
