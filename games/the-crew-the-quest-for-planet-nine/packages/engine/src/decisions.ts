import { EngineError, allSubmitted, cleanChoice, noteEvent, removeFrom, revealSubmissions, submit } from "@pbgo/engine-kit"
import { advance } from "./attempt"
import { isRocket } from "./catalogue"
import { expectPhase, wholeNumber } from "./checks"
import { type Ctx, faceOf, hasJarvis, keyOf, leftOf, membersOf, rightOf } from "./machine"
import { type Choice, type Decision, SIDES, type Side, type State } from "./types"

/**
 * What the crew decides together (open point "how a joint decision is taken", reading 6 of the plan): the distress signal and the side of its pass (pp. 12–13), the task handed over at five players
 * (pp. 18–19), mission 50's roles. While nothing is proposed, every player proposes a choice or passes; when all have passed, nothing is decided (the roles cannot be passed: reading 7). A proposal is
 * made once every other player has accepted it, and a refusal drops it: every player may propose again. JARVIS takes no part: at two players the two players decide. Then the pass itself, a card each,
 * all at once (open point "passing a card").
 */

/** The decision the step going on asks the crew for, `null` at a step that is not one. */
export function decisionOf(s: State): Decision | null {
  return s.phase === "handover" || s.phase === "distress" || s.phase === "roles" ? s.phase : null
}

/** The seats the decision waits for: with no proposal, every player who has not passed; with one, every other player who has not accepted it. */
export function decidersOf(s: State): number[] {
  const seats = s.seats.map((_, seat) => seat)
  const proposal = s.proposal
  if (proposal) return seats.filter((seat) => seat !== proposal.by && !s.accepted.includes(seat))
  return seats.filter((seat) => !s.passed.includes(seat))
}

/** The members of the crew a choice may name. */
function memberIn(s: State, value: unknown, what: string): number {
  const member = wholeNumber(value, what)
  if (!membersOf(s).includes(member)) throw new EngineError("INVALID_CHOICE", `${what} is not a member of the crew`)
  return member
}

/** The choice a proposal makes, read from the action's fields for the decision going on. */
function choiceOf(s: State, about: Decision, raw: Record<string, unknown>): Choice {
  switch (about) {
    case "distress":
      return { side: cleanChoice(raw.side, SIDES) }
    case "handover": {
      const task = wholeNumber(raw.task, "A task")
      const card = s.tasks[task]
      if (!card || card.owner === null) throw new EngineError("INVALID_CHOICE", "That task is not one a member holds")
      const to = memberIn(s, raw.to, "The member who takes it")
      if (to === card.owner) throw new EngineError("INVALID_TARGET", "The task goes to another member than its owner")
      return { task, to }
    }
    case "roles": {
      const first = memberIn(s, raw.first, "The member of the first four tricks")
      const last = memberIn(s, raw.last, "The member of the last trick")
      if (first === last) throw new EngineError("INVALID_TARGET", "The two roles go to two members")
      return { first, last }
    }
  }
}

/** The decision going on, or the action is refused. */
function expectDecision(s: State): Decision {
  const about = decisionOf(s)
  if (!about) throw new EngineError("INVALID_PHASE", "The crew has nothing to decide now")
  return about
}

/** A player proposes a choice to the crew: the side of the distress signal's pass, a task handed over to a member, the two roles of mission 50. */
export function propose(ctx: Ctx, seat: number, raw: Record<string, unknown>): void {
  const { s } = ctx
  const about = expectDecision(s)
  if (s.proposal) throw new EngineError("INVALID_PHASE", "A proposal is on the table: accept or refuse it")
  const choice = choiceOf(s, about, raw)
  s.proposal = { by: seat, choice }
  s.accepted = []
  noteEvent(ctx, { kind: "proposal", about, by: seat, choice })
}

/** A player accepts the proposal on the table; the last one to accept makes the choice. */
export function accept(ctx: Ctx, seat: number): void {
  const { s } = ctx
  const about = expectDecision(s)
  const proposal = s.proposal
  if (!proposal) throw new EngineError("INVALID_PHASE", "Nothing is proposed")
  if (!decidersOf(s).includes(seat)) throw new EngineError("NOT_YOUR_TURN", "The proposal does not wait for you")
  s.accepted.push(seat)
  noteEvent(ctx, { kind: "accepted", about, by: seat })
  if (decidersOf(s).length === 0) decide(ctx, about, proposal.choice)
}

/** A player refuses the proposal on the table: it is dropped, and every player may propose again. */
export function refuse(ctx: Ctx, seat: number): void {
  const { s } = ctx
  const about = expectDecision(s)
  if (!s.proposal) throw new EngineError("INVALID_PHASE", "Nothing is proposed")
  if (!decidersOf(s).includes(seat)) throw new EngineError("NOT_YOUR_TURN", "The proposal does not wait for you")
  noteEvent(ctx, { kind: "refused", about, by: seat })
  s.proposal = null
  s.accepted = []
  s.passed = []
}

/** While nothing is proposed, a player has no choice to propose; once every player has passed, nothing is decided (reading 6). The roles of mission 50 cannot be passed (reading 7). */
export function skipDecision(ctx: Ctx, seat: number): void {
  const { s } = ctx
  const about = expectDecision(s)
  if (about === "roles") throw new EngineError("INVALID_PHASE", "The crew decides the roles before the first trick: propose them")
  if (s.proposal) throw new EngineError("INVALID_PHASE", "A proposal is on the table: accept or refuse it")
  if (s.passed.includes(seat)) throw new EngineError("NOT_YOUR_TURN", "You have passed already")
  s.passed.push(seat)
  if (decidersOf(s).length > 0) return
  noteEvent(ctx, { kind: "passed", about })
  advance(ctx)
}

/** The crew agreed on `choice`: it takes effect, and the attempt goes on. */
function decide(ctx: Ctx, about: Decision, choice: Choice): void {
  const { s } = ctx
  noteEvent(ctx, { kind: "decided", about, choice })
  if ("side" in choice) {
    // Sent now, or passed again in a later attempt of the mission: the token stays active until the mission is completed (p. 13)
    const sent = !s.distress
    s.distress = true
    s.side = choice.side
    noteEvent(ctx, { kind: "distress", side: choice.side, sent })
  } else if ("task" in choice) {
    // The token goes with the task card (p. 16, open point "handing over a task")
    const task = s.tasks[choice.task]!
    const from = task.owner!
    task.owner = choice.to
    noteEvent(ctx, { kind: "handover", task: choice.task, from, to: choice.to })
  } else s.named = [choice.first, choice.last]
  advance(ctx)
}

/** The neighbor a player gives their card to on `side`: left is the next member clockwise, right the previous one; at two players the other player, JARVIS giving and taking nothing (open points "passing a card" and "a crew member in the special rules"). */
export function receiverOf(s: State, seat: number, side: Side): number {
  if (hasJarvis(s)) return 1 - seat
  return side === "left" ? leftOf(s, seat) : rightOf(s, seat)
}

/**
 * In the distress signal's pass, a player gives a card of their hand that is not a rocket (p. 13). The card stays in the hand until every player has given: then all of them go at once, so a card just
 * received is never passed on, and only the giver and the receiver see it (open point "passing a card").
 */
export function give(ctx: Ctx, seat: number, card: unknown): void {
  const { s } = ctx
  expectPhase(s, "give")
  const playerId = s.seats[seat]!
  if (s.gifts[playerId] !== null) throw new EngineError("NOT_YOUR_TURN", "You have given your card")
  const id = wholeNumber(card, "A card")
  if (!s.hands[seat]!.includes(id)) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  if (isRocket(keyOf(s, id))) throw new EngineError("ROCKET_NOT_PASSED", "A rocket card is never passed")
  s.gifts = submit(s.gifts, playerId, id)
  if (allSubmitted(s.gifts)) resolvePass(ctx)
}

/** Every player has given: each card goes to the neighbor on the side agreed, all at once. */
function resolvePass(ctx: Ctx): void {
  const { s } = ctx
  const cards = revealSubmissions(s.gifts, s.seats)
  cards.forEach((card, seat) => removeFrom(s.hands[seat]!, card))
  cards.forEach((card, seat) => {
    const to = receiverOf(s, seat, s.side!)
    s.hands[to]!.push(card)
    noteEvent(ctx, { kind: "give", from: seat, to, card: faceOf(s, card) }, { to: [s.seats[seat]!, s.seats[to]!], masked: { kind: "give", from: seat, to } })
  })
  s.gifts = {}
  advance(ctx)
}
