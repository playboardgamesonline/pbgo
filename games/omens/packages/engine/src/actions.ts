import { EngineError, type SentAction, allSubmitted, noteEvent, openSubmissions, removeFrom, seatAtTable, submit } from "@pbgo/engine-kit"
import { type Ctx, choosable, frontOf, idOf, keyOf, nextDealerOf, sortHand, targetsOf } from "./machine"
import { advance, discardForLuck, lift, nextRound, trigger } from "./round"
import type { Action, Stage, State } from "./types"

/** What a player does, one function per step. Each checks what it is given before it changes anything and throws an `EngineError`; the flow works on a copy, so a refusal leaves the state as it was. */

type At<K extends Stage["kind"]> = Extract<Stage, { kind: K }>

/** A card of the hand of `seat` they may choose now. */
function checkCard(s: State, seat: number, card: unknown): number {
  if (typeof card !== "number") throw new EngineError("INVALID_ACTION", "A card is named by its id")
  if (!s.hands[seat]!.includes(card)) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  if (choosable(s, seat).includes(card)) return card
  if (s.stage.kind === "luck") throw new EngineError("FEAR_STAYS", "Fear is never discarded by Luck")
  if ((s.stage.kind === "betrayal-give" && s.stage.took === card) || (s.stage.kind === "play" && s.stage.not === card)) throw new EngineError("ANOTHER_CARD", "Choose another card than the one that has just come to your hand")
  throw s.law === "lower" ? new EngineError("LAW_LOWER", "The Law asks for a card lower than 15") : new EngineError("LAW_HIGHER", "The Law asks for a card higher than 15")
}

function checkTarget(s: State, seat: number, target: unknown): number {
  const other = typeof target === "string" ? s.seats.indexOf(target) : -1
  if (!targetsOf(s, seat).includes(other)) throw new EngineError("INVALID_TARGET", "You cannot pick that player now")
  return other
}

/** `seat` plays a card, in front of themselves, or in front of the player who played the Dream before them. The Dream may be played in front of a player who has not played: that player then plays in front of `seat`. */
function play(ctx: Ctx, seat: number, stage: At<"play">, action: SentAction): void {
  const { s } = ctx
  const card = checkCard(s, seat, action.card)
  const key = keyOf(s, card)
  const elsewhere = action.front !== undefined && action.front !== idOf(s, stage.front)
  if (elsewhere && key !== "dream") throw new EngineError("INVALID_TARGET", "Only the Dream is played in front of another player")
  const front = elsewhere ? checkTarget(s, seat, action.front) : stage.front
  removeFrom(s.hands[seat]!, card)
  s.table.push({ seat: front, card })
  noteEvent(ctx, { kind: "play", by: idOf(s, seat), front: idOf(s, front), card: key })
  if (elsewhere) s.stage = { kind: "play", seat: front, front: seat }
  else trigger(ctx, front)
}

function law(ctx: Ctx, seat: number, side: unknown): void {
  if (side !== "lower" && side !== "higher") throw new EngineError("INVALID_CHOICE", "The Law is lower or higher")
  ctx.s.law = side
  noteEvent(ctx, { kind: "law", by: idOf(ctx.s, seat), side })
  advance(ctx)
}

/** Jealousy changes places with the card taken, whose effect is not played again. */
function jealousy(ctx: Ctx, seat: number, target: unknown): void {
  const { s } = ctx
  const [mine, theirs] = [frontOf(s, seat)!, frontOf(s, checkTarget(s, seat, target))!]
  noteEvent(ctx, { kind: "jealousy", by: idOf(s, seat), with: idOf(s, theirs.seat), card: keyOf(s, theirs.card) })
  ;[mine.card, theirs.card] = [theirs.card, mine.card]
  advance(ctx)
}

/** Takes the card in front of `target` off the table. */
function takeOff(ctx: Ctx, target: number): number {
  const { s } = ctx
  const { card } = frontOf(s, target)!
  s.table = s.table.filter((play) => play.seat !== target)
  lift(ctx, card)
  return card
}

/** Wrath sends a card back to the hand of the player it lies in front of, who plays another one. */
function wrath(ctx: Ctx, seat: number, target: unknown): void {
  const { s } = ctx
  const other = checkTarget(s, seat, target)
  const card = takeOff(ctx, other)
  noteEvent(ctx, { kind: "wrath", by: idOf(s, seat), to: idOf(s, other), card: keyOf(s, card) })
  s.hands[other] = sortHand(s, [...s.hands[other]!, card])
  s.stage = { kind: "play", seat: other, front: other, not: card }
}

/** Betrayal, first half: `seat` takes the card in front of another player into their hand. */
function betray(ctx: Ctx, seat: number, target: unknown): void {
  const { s } = ctx
  const other = checkTarget(s, seat, target)
  const card = takeOff(ctx, other)
  noteEvent(ctx, { kind: "betrayal", by: idOf(s, seat), from: idOf(s, other), card: keyOf(s, card) })
  s.hands[seat] = sortHand(s, [...s.hands[seat]!, card])
  s.stage = { kind: "betrayal-give", seat, target: other, took: card }
}

/** Betrayal, second half: a card of their hand takes its place; the player it lies in front of resolves it. */
function betrayGive(ctx: Ctx, seat: number, stage: At<"betrayal-give">, value: unknown): void {
  const { s } = ctx
  const card = checkCard(s, seat, value)
  removeFrom(s.hands[seat]!, card)
  s.table.push({ seat: stage.target, card })
  noteEvent(ctx, { kind: "placed", by: idOf(s, seat), front: idOf(s, stage.target), card: keyOf(s, card) })
  trigger(ctx, stage.target)
}

function secret(ctx: Ctx, seat: number, target: unknown, way: unknown): void {
  const { s } = ctx
  const other = checkTarget(s, seat, target)
  if (way !== "show" && way !== "ask") throw new EngineError("INVALID_CHOICE", "Show a card or ask for one")
  noteEvent(ctx, { kind: "asked", by: idOf(s, seat), to: idOf(s, other), way })
  s.stage = way === "show" ? { kind: "secret-show", seat, to: other } : { kind: "secret-show", seat: other, to: seat }
}

function show(ctx: Ctx, seat: number, stage: At<"secret-show">, value: unknown): void {
  const { s } = ctx
  const card = checkCard(s, seat, value)
  const [by, to] = [idOf(s, seat), idOf(s, stage.to)]
  noteEvent(ctx, { kind: "showed", by, to, card: keyOf(s, card) }, { to: [by, to], masked: { kind: "showed", by, to } })
  advance(ctx)
}

function absolute(ctx: Ctx, seat: number, target: unknown): void {
  const { s } = ctx
  const other = checkTarget(s, seat, target)
  noteEvent(ctx, { kind: "exchange", by: idOf(s, seat), with: idOf(s, other) })
  s.stage = { kind: "exchange", seat, with: other, gives: openSubmissions([idOf(s, seat), idOf(s, other)]) }
}

/** The Absolute: each of the two chooses a card, and may choose again until the other has; then the cards change hands. */
function give(ctx: Ctx, seat: number, stage: At<"exchange">, value: unknown): void {
  const { s } = ctx
  if (seat !== stage.seat && seat !== stage.with) throw new EngineError("NOT_YOUR_TURN", "You do not exchange a card")
  const card = checkCard(s, seat, value)
  stage.gives = submit(stage.gives, idOf(s, seat), card)
  if (!allSubmitted(stage.gives)) return
  const [a, b] = [idOf(s, stage.seat), idOf(s, stage.with)]
  const [mine, theirs] = [stage.gives[a]!, stage.gives[b]!]
  removeFrom(s.hands[stage.seat]!, mine)
  removeFrom(s.hands[stage.with]!, theirs)
  s.hands[stage.seat] = sortHand(s, [...s.hands[stage.seat]!, theirs])
  s.hands[stage.with] = sortHand(s, [...s.hands[stage.with]!, mine])
  noteEvent(ctx, { kind: "exchanged", players: [a, b], cards: [keyOf(s, mine), keyOf(s, theirs)] }, { to: [a, b], masked: { kind: "exchanged", players: [a, b] } })
  advance(ctx)
}

/** The steps each action is taken at. */
const STAGES: Record<Action["type"], readonly Stage["kind"][]> = {
  play: ["play"],
  law: ["law"],
  take: ["jealousy", "wrath", "betrayal"],
  secret: ["secret"],
  absolute: ["absolute"],
  choose: ["betrayal-give", "secret-show", "exchange", "luck"],
  deal: ["scored"],
}

/** The rules of an action: the flow of the kit has checked that the game is not over and that the action is well formed. */
export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const seat = seatAtTable(s.seats, action.playerId)
  const { stage } = s
  if (!STAGES[action.type].includes(stage.kind)) throw new EngineError("INVALID_PHASE", "The game does not take that now")
  if (stage.kind === "scored") {
    if (s.break || seat !== nextDealerOf(s)) throw new EngineError("NOT_YOUR_TURN", "Another player deals the next round")
    return nextRound(ctx)
  }
  if (stage.kind === "exchange") return give(ctx, seat, stage, action.card)
  if (stage.seat !== seat) throw new EngineError("NOT_YOUR_TURN", "It is not your turn")
  switch (stage.kind) {
    case "play":
      return play(ctx, seat, stage, action)
    case "law":
      return law(ctx, seat, action.side)
    case "jealousy":
      return jealousy(ctx, seat, action.target)
    case "wrath":
      return wrath(ctx, seat, action.target)
    case "betrayal":
      return betray(ctx, seat, action.target)
    case "betrayal-give":
      return betrayGive(ctx, seat, stage, action.card)
    case "secret":
      return secret(ctx, seat, action.target, action.way)
    case "secret-show":
      return show(ctx, seat, stage, action.card)
    case "absolute":
      return absolute(ctx, seat, action.target)
    case "luck":
      return discardForLuck(ctx, seat, checkCard(s, seat, action.card))
  }
}

/** What a player does with cards that everybody sees may be undone while the round goes on. Never a card shown or exchanged in secret, nor the deal. */
export const takeBack = (before: State, action: Action, after: State): boolean => after.stage.kind !== "scored" && action.type !== "deal" && before.stage.kind !== "secret-show" && before.stage.kind !== "exchange"
