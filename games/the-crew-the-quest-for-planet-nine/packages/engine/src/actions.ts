import { EngineError, type PlayerAction, cleanChoice, isNextRound, noteEvent, seatOf, startBreak } from "@pbgo/engine-kit"
import { advance, dealAttempt, place } from "./attempt"
import { expectCommander, expectPhase, wholeNumber } from "./checks"
import { answer, keepTokens, moveToken, pick } from "./commander"
import { accept, decisionOf, give, propose, refuse, skipDecision } from "./decisions"
import { verdictOf } from "./judge"
import { type Ctx, JARVIS, actorOf, close, isJarvis, jarvisUp, nextToPlayOf, open, playableOf } from "./machine"
import { communicate, skipWindow, windowOpen } from "./radio"
import { isLost, isOver, takerOf } from "./turns"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, type CrewStep, JARVIS_SEATS, type State } from "./types"

/**
 * What a player does, one function per action. Every one of them checks what it is given before it changes anything and throws an `EngineError` (the codes are `CREW_ERROR_CODES`): `step` works on a
 * copy, so a refusal leaves the state as it was.
 */

/**
 * At two players, the commander seats JARVIS after themselves or after the other player, for the task selection and every trick of the attempt (open point "where it sits").
 */
function seatJarvis(ctx: Ctx, seat: number, after: unknown): void {
  const { s } = ctx
  expectPhase(s, "seat")
  expectCommander(s, seat)
  const chosen = cleanChoice(after, JARVIS_SEATS)
  const other = 1 - s.commander
  s.order = chosen === "commander" ? [s.commander, JARVIS, other] : [s.commander, other, JARVIS]
  noteEvent(ctx, { kind: "seat", after: chosen })
  advance(ctx)
}

/** The member whose turn it is takes a task card that nobody has taken (pp. 8–9); the commander takes JARVIS's (p. 20). The last one taken ends the selection. */
function take(ctx: Ctx, seat: number, task: unknown): void {
  const { s } = ctx
  expectPhase(s, "take")
  const member = takerOf(s)
  if (actorOf(s, member) !== seat) throw new EngineError("NOT_YOUR_TURN", "Another member takes a task now")
  const at = wholeNumber(task, "A task")
  const chosen = s.tasks[at]
  if (!chosen || chosen.owner !== null) throw new EngineError("INVALID_CHOICE", "That task is not one left to take")
  chosen.owner = member
  noteEvent(ctx, { kind: "take", member, task: at })
  if (s.tasks.every((one) => one.owner !== null)) advance(ctx)
}

/**
 * The member whose turn it is plays a card (pp. 3–4): from their hand, or, for the commander on JARVIS's turn, one of JARVIS's face-up cards (p. 20); the suit led when they hold it. The lead waits for
 * the window before the trick to close.
 */
function play(ctx: Ctx, seat: number, card: unknown): void {
  const { s } = ctx
  expectPhase(s, "tricks")
  const member = nextToPlayOf(s)
  if (member === undefined || actorOf(s, member) !== seat) throw new EngineError("NOT_YOUR_TURN", "Another member plays now")
  if (windowOpen(s)) throw new EngineError("NOT_YOUR_TURN", "The window before the trick waits for the others")
  const id = wholeNumber(card, "A card")
  const held = isJarvis(s, member) ? jarvisUp(s) : s.hands[member]!
  if (!held.includes(id)) throw new EngineError("UNKNOWN_CARD", isJarvis(s, member) ? "That card is not one of JARVIS's face-up cards" : "That card is not in your hand")
  if (!playableOf(s, member).includes(id)) throw new EngineError("MUST_FOLLOW_SUIT", "Follow the suit led while you hold it")
  place(ctx, { member, card: id })
}

/** A player has nothing more to do: in the window before a trick, or in a decision of the crew with nothing proposed; the commander keeps the tokens as they were laid. */
function skip(ctx: Ctx, seat: number): void {
  if (decisionOf(ctx.s)) return skipDecision(ctx, seat)
  if (ctx.s.phase === "tokens") return keepTokens(ctx, seat)
  skipWindow(ctx, seat)
}

/** After an attempt lost with no clock, its commander deals the next one (reading 1 of the plan). */
function dealNext(ctx: Ctx, seat: number): void {
  const { s } = ctx
  if (s.break) throw new EngineError("NOT_YOUR_TURN", "The clock deals the next attempt")
  expectCommander(s, seat)
  dealAttempt(ctx, s.attempt + 1)
}

/** The break is over: the clock deals the next attempt. */
function nextRound(ctx: Ctx): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The mission is completed")
  if (!isLost(s)) throw new EngineError("INVALID_PHASE", "The attempt is not over")
  dealAttempt(ctx, s.attempt + 1)
}

/**
 * A step that lost an attempt at the time `at` starts the clock of the break: the count the board plays, then the time to read it (`startBreak`). Nothing when the time is not known, and for a break
 * that runs already.
 */
export function rest(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  if (s.break || verdictOf(s)?.kind !== "lost") return
  const timer = startBreak(at, COUNT_SECONDS)
  if (timer) s.break = timer
}

function isActionType(type: string): type is Action["type"] {
  return (CLIENT_ACTIONS as readonly string[]).includes(type)
}

/**
 * Checks, in this order: the mission is not completed; the action is well formed; the player sits at the table; the step takes the action; the move is theirs; then the action's own rules.
 */
export function perform(ctx: Ctx, input: unknown): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The mission is completed")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  const seat = seatOf(s.seats, by)
  if (seat < 0) throw new EngineError("UNKNOWN_PLAYER", "You are not at the table")
  if (isLost(s)) {
    if (type !== "deal") throw new EngineError("INVALID_PHASE", "The attempt is lost: the next one is dealt")
    dealNext(ctx, seat)
    return
  }
  switch (type) {
    case "seatJarvis":
      return seatJarvis(ctx, seat, raw.after)
    case "moveToken":
      return moveToken(ctx, seat, raw.from, raw.to)
    case "take":
      return take(ctx, seat, raw.task)
    case "answer":
      return answer(ctx, seat, raw.yes)
    case "pick":
      return pick(ctx, seat, raw.member)
    case "propose":
      return propose(ctx, seat, raw)
    case "accept":
      return accept(ctx, seat)
    case "refuse":
      return refuse(ctx, seat)
    case "skip":
      return skip(ctx, seat)
    case "give":
      return give(ctx, seat, raw.card)
    case "communicate":
      return communicate(ctx, seat, raw.card)
    case "play":
      return play(ctx, seat, raw.card)
    default:
      throw new EngineError("INVALID_PHASE", "The attempt is not at a step that takes it")
  }
}

/** Plays one action on `state`. Gives the new state and what happened (the events a log is made of). `state` is never touched. Throws an `EngineError` when the action is refused. */
export function step(state: State, action: Action): CrewStep {
  const ctx = open(state)
  // What a client sends is not checked yet: `perform` refuses what is not an action
  const sent = action as PlayerAction | null
  if (typeof sent === "object" && sent !== null && isNextRound(sent)) nextRound(ctx)
  else perform(ctx, action)
  rest(ctx, typeof sent === "object" && sent !== null ? sent.at : undefined)
  return close(ctx)
}
