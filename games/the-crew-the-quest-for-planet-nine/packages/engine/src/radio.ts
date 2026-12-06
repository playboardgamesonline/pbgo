import { EngineError, noteEvent } from "@pbgo/engine-kit"
import { isRocket, suitOf, valueOf } from "./catalogue"
import { wholeNumber } from "./checks"
import { verdictOf } from "./judge"
import { type Ctx, actorOf, faceOf, keyOf, leaderOf, missionOfState } from "./machine"
import type { Place, State } from "./types"

/**
 * The radio communication (pp. 5–7) with its dead zone and its disruption (p. 17), and the window before a trick (open point "communication before a trick", reading 4 of the plan): before each trick,
 * every player who may still communicate in this attempt says whether they do, in any order; the window closes once each of them has said "nothing more", a communication opens it again for the others,
 * and the leader's card counts as the leader's own "nothing more". JARVIS has no radio (open point "a crew member in the special rules").
 */

/** Why `seat` may not communicate before the next trick, by the rules alone (public facts): their radio is used (p. 5), the radio is disrupted (p. 17), or the commander named them in mission 11. */
export function radioBar(s: State, seat: number): "RADIO_USED" | "RADIO_DISRUPTED" | "RADIO_SILENCED" | null {
  const m = missionOfState(s)
  if (s.radio[seat] !== null) return "RADIO_USED"
  if (s.tricks.length + 1 < m.radioFrom) return "RADIO_DISRUPTED"
  if (m.silence && s.named[0] === seat) return "RADIO_SILENCED"
  return null
}

/** The attempt is between two tricks (or before the first): at its tricks, going on, and no card of the next trick played (p. 5: "before a trick and never during one"). */
export const beforeTrick = (s: State): boolean => s.phase === "tricks" && s.trick.length === 0 && verdictOf(s) === null

/** Whether `seat` may communicate now. */
export const mayCommunicate = (s: State, seat: number): boolean => beforeTrick(s) && radioBar(s, seat) === null

/** The seats the window waits for: who may still communicate and has not said "nothing more", in seat order. */
export const pendingOf = (s: State): number[] => s.seats.flatMap((_, seat) => (mayCommunicate(s, seat) && !s.passed.includes(seat) ? [seat] : []))

/** The seat that plays the lead of the next trick: the leader's own, or the commander's when JARVIS leads (p. 20). */
export const leadSeatOf = (s: State): number => actorOf(s, leaderOf(s))

/** The window before a trick is open: a player other than the one who plays the lead may still communicate and has not said "nothing more". */
export function windowOpen(s: State): boolean {
  const lead = leadSeatOf(s)
  return pendingOf(s).some((seat) => seat !== lead)
}

/**
 * Where the radio token goes on `card` in `hand` (p. 6, open point "the only card"): in the middle of the only card of its color, on top of the highest, at the bottom of the lowest. `undefined` for a card
 * that cannot be communicated: a rocket, or a card with a higher and a lower card of its color in the hand.
 */
export function placeIn(s: State, hand: readonly number[], card: number): Place | undefined {
  const key = keyOf(s, card)
  if (isRocket(key)) return undefined
  const values = hand.map((id) => keyOf(s, id)).flatMap((other) => (suitOf(other) === suitOf(key) ? [valueOf(other)] : []))
  if (values.length === 1) return "middle"
  if (valueOf(key) === Math.max(...values)) return "top"
  if (valueOf(key) === Math.min(...values)) return "bottom"
  return undefined
}

/** The cards `seat` may communicate now, in the order of the hand, with the place the token would take: `null` in a dead zone (p. 17). None when they may not communicate now. */
export function communicableOf(s: State, seat: number): { card: number; place: Place | null }[] {
  if (!mayCommunicate(s, seat)) return []
  const dead = missionOfState(s).deadZone
  const hand = s.hands[seat]!
  return hand.flatMap((card) => {
    const place = placeIn(s, hand, card)
    return place === undefined ? [] : [{ card, place: dead ? null : place }]
  })
}

/**
 * A player lays a color card of their hand with the radio token (pp. 5–7): before a trick, once per attempt, the highest, the only or the lowest card of its color, the place following from the hand
 * (reading 8 of the plan). The card stays in the hand and is played as usual; in a dead zone the token lies red beside it, with no place (p. 17). The window opens again for the others.
 */
export function communicate(ctx: Ctx, seat: number, card: unknown): void {
  const { s } = ctx
  if (!beforeTrick(s)) throw new EngineError("INVALID_PHASE", "Communicate before a trick, never during one")
  const bar = radioBar(s, seat)
  if (bar === "RADIO_USED") throw new EngineError("RADIO_USED", "You have communicated in this attempt already")
  if (bar === "RADIO_DISRUPTED") throw new EngineError("RADIO_DISRUPTED", "The radio is disrupted before this trick")
  if (bar === "RADIO_SILENCED") throw new EngineError("RADIO_SILENCED", "The commander named you: you do not communicate in this attempt")
  const id = wholeNumber(card, "A card")
  const hand = s.hands[seat]!
  if (!hand.includes(id)) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  const place = placeIn(s, hand, id)
  if (place === undefined) throw new EngineError("CANNOT_COMMUNICATE", "Communicate a color card that is the highest, the only or the lowest of its color in your hand")
  const laid = missionOfState(s).deadZone ? null : place
  s.radio[seat] = { card: id, place: laid }
  s.passed = []
  noteEvent(ctx, { kind: "communicate", member: seat, card: faceOf(s, id), place: laid })
}

/** In the window, a player says they have nothing more to do before this trick. They may still communicate while the window is open (reading 4). */
export function skipWindow(ctx: Ctx, seat: number): void {
  const { s } = ctx
  if (!beforeTrick(s)) throw new EngineError("INVALID_PHASE", "There is nothing to pass during a trick")
  if (!pendingOf(s).includes(seat)) throw new EngineError("NOT_YOUR_TURN", "The window before the trick does not wait for you")
  s.passed.push(seat)
}
