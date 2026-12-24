import {
  EngineError,
  type PlayerAction,
  allSubmitted,
  cleanChoices,
  cleanNumber,
  isNextRound,
  isSystemAction,
  noteEvent,
  playerAt,
  seatOf,
  startBreak,
  submit,
} from "@pbgo/engine-kit"
import { JOKER_MAX, JOKER_MIN } from "./catalogue"
import type { Mission } from "./missions"
import {
  type Ctx,
  betRefusal,
  close,
  isJoker,
  isKind,
  isOver,
  leaderOf,
  missionOf,
  nextBettorOf,
  nextDealerOf,
  nextToPlayOf,
  open,
  playableOf,
  tricksToPlay,
} from "./machine"
import { afterBets, dealRound, endLook, place, resolveGives, resolvePartners, resolvePasses, resolveTogether, showHands, takeTrick } from "./round"
import { type Action, CLIENT_ACTIONS, COUNT_SECONDS, HIDE, type PiliPiliStep, SHOW, type State } from "./types"

/**
 * What a player does, one function per action. Every one of them checks what it is given before it changes anything and throws an `EngineError` (`PILI_PILI_ERROR_CODES`): `step` works on a copy, so a refusal
 * leaves the state as it was.
 */

/**
 * `seat` bets `amount` tricks on their turn (p. 4): a whole number from 0 to the tricks of the round, not what makes the total of the bets equal to the tricks when they bet last (p. 4), nor what the mission
 * forbids (pp. 14, 18). The bet is public at once. Nobody bets while the hands of Three seconds and Blind are being dealt. With no clock, their look ends with the first bet; the last bet ends it in any case, and the mission does what it does after the bets.
 */
export function bet(ctx: Ctx, seat: number, amount: unknown): void {
  const { s } = ctx
  if (s.dealClock) throw new EngineError("INVALID_PHASE", "The hands are being dealt")
  if (nextBettorOf(s) !== seat) throw new EngineError("NOT_YOUR_TURN", "It is not your turn to bet")
  if (amount === undefined) throw new EngineError("INVALID_ACTION", "A bet says how many tricks")
  const value = cleanNumber(amount, { min: 0, max: tricksToPlay(s) })
  switch (betRefusal(s, seat, value)) {
    case "BET_TOTAL":
      throw new EngineError("BET_TOTAL", "The total of the bets may not equal the number of tricks")
    case "BET_FORBIDDEN":
      throw new EngineError("BET_FORBIDDEN", "The mission forbids that bet")
    case "BET_COPY":
      throw new EngineError("BET_COPY", "You may not bet the same as the player before you")
    case null:
      break
  }
  if (s.look && !s.lookClock) endLook(ctx)
  s.bets[seat] = value
  noteEvent(ctx, { kind: "bet", by: playerAt(s.seats, seat), amount: value })
  if (nextBettorOf(s) === undefined) afterBets(ctx)
}

/** The Joker's value, from 0 to 56, read for the Joker only (p. 5). */
function jokerValue(s: State, card: number, value: unknown): number | undefined {
  if (!isJoker(s, card)) return undefined
  if (value === undefined) throw new EngineError("INVALID_ACTION", "The Joker is played with a value")
  return cleanNumber(value, { min: JOKER_MIN, max: JOKER_MAX })
}

/** Checks a card `seat` names for the trick: one of their hand, which the mission lets them play (p. 19). */
function checkCard(s: State, seat: number, card: unknown): number {
  if (typeof card !== "number") throw new EngineError("INVALID_ACTION", "A card is named by its id")
  if (!s.hands[seat]!.includes(card)) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  if (!playableOf(s, seat).includes(card)) throw new EngineError("HIGHEST_OR_LOWEST", "Play the highest or the lowest card of your hand")
  return card
}

/**
 * `seat` plays the card `card` of their hand to the trick (p. 5), the Joker with its value. One player after the other from the leader; with Together every player chooses at once and may choose again until
 * the last one has, which turns the cards over (p. 16). A complete trick is taken.
 */
export function playCard(ctx: Ctx, seat: number, card: unknown, value?: unknown): void {
  const { s } = ctx
  const by = playerAt(s.seats, seat)
  if (isKind(s, "together")) {
    if (!Object.hasOwn(s.together, by)) throw new EngineError("NOT_YOUR_TURN", "Every player has chosen")
    const id = checkCard(s, seat, card)
    const joker = jokerValue(s, id, value)
    s.together = submit(s.together, by, joker === undefined ? { card: id } : { card: id, value: joker })
    noteEvent(ctx, { kind: "chose", by })
    if (allSubmitted(s.together)) {
      resolveTogether(ctx, leaderOf(s))
      takeTrick(ctx)
    }
    return
  }
  if (nextToPlayOf(s) !== seat) throw new EngineError("NOT_YOUR_TURN", "It is not your turn to play")
  const id = checkCard(s, seat, card)
  const joker = jokerValue(s, id, value)
  place(ctx, joker === undefined ? { seat, card: id } : { seat, card: id, value: joker })
  if (s.trick.length === s.seats.length) takeTrick(ctx)
}

/** Pass one, two or three cards: `seat` chooses the cards they give (p. 14), as many different cards of their hand as the mission says. They may choose again until the last player has. */
export function passCards(ctx: Ctx, seat: number, cards: unknown): void {
  const { s } = ctx
  const mission = missionOf(s)?.mission
  if (mission?.kind !== "pass") throw new RangeError("Cards are passed with a passing mission only")
  const chosen = cleanChoices(cards, s.hands[seat]!, { min: mission.count, max: mission.count })
  const by = playerAt(s.seats, seat)
  s.passes = submit(s.passes, by, chosen)
  noteEvent(ctx, { kind: "chose", by })
  if (allSubmitted(s.passes)) resolvePasses(ctx)
}

/** The seat of `target`, another player of the table. */
function otherSeat(s: State, seat: number, target: unknown): number {
  const other = typeof target === "string" ? seatOf(s.seats, target) : -1
  if (other < 0 || other === seat) throw new EngineError("INVALID_TARGET", "Pick another player of the table")
  return other
}

/** Partner: `seat` picks another player (p. 18, reading "Partner and oneself"). They may pick again until the last player has. */
export function pickPartner(ctx: Ctx, seat: number, target: unknown): void {
  const { s } = ctx
  const other = otherSeat(s, seat, target)
  const by = playerAt(s.seats, seat)
  s.partners = submit(s.partners, by, playerAt(s.seats, other))
  noteEvent(ctx, { kind: "chose", by })
  if (allSubmitted(s.partners)) resolvePartners(ctx)
}

/** Swap: the winner of the trick picks the player they swap a card with (p. 19); then both choose the card they give. */
export function pickSwap(ctx: Ctx, seat: number, target: unknown): void {
  const { s } = ctx
  if (leaderOf(s) !== seat) throw new EngineError("NOT_YOUR_TURN", "The winner of the trick picks who to swap with")
  const other = otherSeat(s, seat, target)
  s.swapWith = other
  s.gives = { [playerAt(s.seats, seat)]: null, [playerAt(s.seats, other)]: null }
  s.stage = "give"
  noteEvent(ctx, { kind: "swap", by: playerAt(s.seats, seat), with: playerAt(s.seats, other) })
}

/** Swap: one of the two players gives the card `card` of their hand, any card, the Joker too (reading "Swap and the trick order"). They may choose again until the other has. */
export function giveCard(ctx: Ctx, seat: number, card: unknown): void {
  const { s } = ctx
  const by = playerAt(s.seats, seat)
  if (!Object.hasOwn(s.gives, by) || s.swapWith === null) throw new EngineError("NOT_YOUR_TURN", "You do not swap a card")
  if (typeof card !== "number") throw new EngineError("INVALID_ACTION", "A card is named by its id")
  if (!s.hands[seat]!.includes(card)) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  s.gives = submit(s.gives, by, card)
  noteEvent(ctx, { kind: "chose", by })
  if (allSubmitted(s.gives)) resolveGives(ctx, leaderOf(s), s.swapWith)
}

/** Between two rounds with no clock, the next dealer, the seat after the dealer, deals the next round (p. 4). */
export function dealNext(ctx: Ctx, seat: number, at?: number): void {
  const { s } = ctx
  if (s.break || seat !== nextDealerOf(s)) throw new EngineError("NOT_YOUR_TURN", "Another player deals the next round")
  dealRound(ctx, s.round + 1, seat, at)
}

/** The break is over: the clock deals the next round, in the name of the next dealer. */
function nextRound(ctx: Ctx, at: number): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (s.stage !== "scored") throw new EngineError("INVALID_PHASE", "The round is not over")
  dealRound(ctx, s.round + 1, nextDealerOf(s), at)
}

/** The hands of Three seconds or Blind are dealt: the clock shows them and the look starts (reading "The timers online"). */
function show(ctx: Ctx, at: number): void {
  if (!ctx.s.dealClock) throw new EngineError("INVALID_PHASE", "No hand is being dealt for a look")
  showHands(ctx, at)
}

/** The look of Three seconds or Blind is over: the clock hides the hands (reading "The timers online"). */
function hide(ctx: Ctx): void {
  if (!ctx.s.look) throw new EngineError("INVALID_PHASE", "No hand is being looked at")
  endLook(ctx)
}

/** A step that ended a round at the time `at` starts the clock of the break. Nothing when the game is over, when the time is not known, and for a break that runs already. */
export function rest(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  if (s.break || s.stage !== "scored" || isOver(s)) return
  const timer = startBreak(at, COUNT_SECONDS)
  if (timer) s.break = timer
}

function isActionType(type: string): type is (typeof CLIENT_ACTIONS)[number] {
  return (CLIENT_ACTIONS as readonly string[]).includes(type)
}

/** The stage each action of a player is taken at. */
const STAGE_OF = { bet: "bet", pass: "pass", partner: "partner", play: "play", swap: "pick", give: "give", deal: "scored" } as const

/** Checks, in this order: the game is not over; the action is well formed; the player sits at the table; the stage takes the action; then the action's own rules. */
export function perform(ctx: Ctx, input: unknown): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  const seat = seatOf(s.seats, by)
  if (seat < 0) throw new EngineError("UNKNOWN_PLAYER", "You are not at the table")
  if (s.stage !== STAGE_OF[type]) throw new EngineError("INVALID_PHASE", "The game does not take that now")
  switch (type) {
    case "bet":
      return bet(ctx, seat, raw.amount)
    case "pass":
      return passCards(ctx, seat, raw.cards)
    case "partner":
      return pickPartner(ctx, seat, raw.target)
    case "play":
      return playCard(ctx, seat, raw.card, raw.value)
    case "swap":
      return pickSwap(ctx, seat, raw.target)
    case "give":
      return giveCard(ctx, seat, raw.card)
    case "deal":
      return dealNext(ctx, seat, typeof raw.at === "number" ? raw.at : undefined)
  }
}

/** Plays one action on `state`. Gives the new state and what happened. `state` is never touched. Throws an `EngineError` when the action is refused. */
export function step(state: State, action: Action): PiliPiliStep {
  const ctx = open(state)
  // What a client sends is not checked yet: `perform` refuses what is not an action
  const sent = action as PlayerAction | null
  const at = typeof sent === "object" && sent !== null && typeof sent.at === "number" ? sent.at : undefined
  if (typeof sent === "object" && sent !== null && isNextRound(sent) && at !== undefined) nextRound(ctx, at)
  else if (typeof sent === "object" && sent !== null && sent.type === SHOW && isSystemAction(sent) && at !== undefined) show(ctx, at)
  else if (typeof sent === "object" && sent !== null && sent.type === HIDE && isSystemAction(sent)) hide(ctx)
  else perform(ctx, action)
  rest(ctx, at)
  return close(ctx)
}

/** The missions that hide cards or choices from their own players until they are played: nothing is taken back there. */
const HIDING: readonly Mission["kind"][] = ["blind", "forehead", "three-seconds", "together"]

/** A bet or a card played may be taken back while its step goes on: the last bet and the last card of a trick can set off what the mission does. With a mission that hides the hands, nothing is. */
export function takeBack(before: State, action: Action, after: State): boolean {
  if (action.type !== "bet" && action.type !== "play") return false
  if (HIDING.some((kind) => isKind(before, kind))) return false
  return after.stage === before.stage && after.rng === before.rng && after.deck.length === before.deck.length
}
