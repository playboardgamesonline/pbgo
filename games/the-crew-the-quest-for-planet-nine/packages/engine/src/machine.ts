import { type StepContext, closeStep, faceOfId, keyOfId, openStep, playableCards, trickWinner } from "@pbgo/engine-kit"
import { CATALOGUE, type CardKey, type Suit, TRUMP, suitOf, valueOf } from "./catalogue"
import { type Mission, missionOf } from "./missions"
import { missionNumberOf } from "./options"
import type { CrewEvent, Face, Play, State } from "./types"

/**
 * The machinery every rule is written with: one step of the game is `open` (a private copy of the state), a few mutations, then `close` (the new state and what happened). Nothing mutates the state that
 * came in, and nothing draws from `Math.random`. This file adds what is The Crew's and works out from the state what it does not store: the crew and its order, who leads and who plays, the suit led,
 * the winner of a trick and the tricks of each member.
 */

/** What a step works on. `s` is a copy of the state: mutate it freely. `rng` shuffles and draws, `idsRng` issues the ids of a deal; `events` is what happened so far. */
export type Ctx = StepContext<State, CrewEvent, "rng" | "idsRng">

/** A step starts here: a copy of the state to mutate, with both streams picked up where the last step left them. */
export const open = (state: State): Ctx => openStep<State, CrewEvent, "rng" | "idsRng">(state, ["rng", "idsRng"])

/** A step ends here: the streams are saved back into the state, which comes out with what happened. */
export const close = (ctx: Ctx) => closeStep(ctx)

// --- Cards

/** The face of the card that holds `id`. An id nobody holds is a bug of the engine. */
export const keyOf = (s: Pick<State, "ids">, id: number): CardKey => keyOfId(s.ids, CATALOGUE, id)

/** The card that holds `id`, as a view shows it. */
export const faceOf = (s: Pick<State, "ids">, id: number): Face => faceOfId(s.ids, CATALOGUE, id)

/** The id the card of face `key` holds in this attempt. */
export function idOf(s: Pick<State, "ids">, key: CardKey): number {
  const id = s.ids[CATALOGUE.indexOf(key)]
  if (id === undefined) throw new RangeError(`No card ${key} in the catalogue`)
  return id
}

/** The suit of the card that holds `id`. */
export const suitOfId = (s: Pick<State, "ids">, id: number): Suit => suitOf(keyOf(s, id))

// --- The mission and the crew

/** The mission the table plays. */
export const missionOfState = (s: Pick<State, "options">): Mission => missionOf(missionNumberOf(s.options))

/** JARVIS's member number at two players (pp. 19–20). */
export const JARVIS = 2

/** A table of two players plays with JARVIS, a third crew member (pp. 19–20). */
export const hasJarvis = (s: Pick<State, "seats">): boolean => s.seats.length === 2

/** How many members the crew has: the players, and JARVIS at two players. */
export const crewSize = (s: Pick<State, "seats">): number => (hasJarvis(s) ? 3 : s.seats.length)

/** The members of the crew, by number. */
export const membersOf = (s: Pick<State, "seats">): number[] => Array.from({ length: crewSize(s) }, (_, member) => member)

export const isJarvis = (s: Pick<State, "seats">, member: number): boolean => hasJarvis(s) && member === JARVIS

/** The seat of the player who acts for a member: their own, or the commander's for JARVIS (p. 20). */
export const actorOf = (s: Pick<State, "seats" | "commander">, member: number): number => (isJarvis(s, member) ? s.commander : member)

/** The player of a member, `null` for JARVIS. */
export const playerOf = (s: Pick<State, "seats">, member: number): string | null => (isJarvis(s, member) ? null : s.seats[member]!)

/** The member after `member` in the clockwise order: on their left (open point "passing a card"). */
export function leftOf(s: Pick<State, "order">, member: number): number {
  const at = s.order.indexOf(member)
  if (at < 0) throw new RangeError(`Member ${member} is not in the crew's order`)
  return s.order[(at + 1) % s.order.length]!
}

/** The member before `member` in the clockwise order: on their right, who plays just before them. */
export function rightOf(s: Pick<State, "order">, member: number): number {
  const at = s.order.indexOf(member)
  if (at < 0) throw new RangeError(`Member ${member} is not in the crew's order`)
  return s.order[(at + s.order.length - 1) % s.order.length]!
}

/** The members in clockwise order from `member`'s left, `member` last: the order of the answers and of the commander's picks. */
export function roundFrom(s: Pick<State, "order">, member: number): number[] {
  const at = s.order.indexOf(member)
  return [...s.order.slice(at + 1), ...s.order.slice(0, at + 1)]
}

/** The tricks of an attempt: as many as the smallest hand, 13 at two and three players, 10 at four, 8 at five (pp. 8, 19–20). */
export function tricksPerAttempt(s: Pick<State, "seats">): number {
  const players = s.seats.length
  return players <= 3 ? 13 : 40 / players
}

/** JARVIS's face-up cards, column by column. */
export const jarvisUp = (s: Pick<State, "jarvis">): number[] => (s.jarvis ? s.jarvis.up.filter((card): card is number => card !== null) : [])

/** The cards a member holds: their hand, or JARVIS's rows. */
export function heldBy(s: Pick<State, "seats" | "hands" | "jarvis">, member: number): number[] {
  if (!isJarvis(s, member)) return s.hands[member]!
  const rows = s.jarvis!
  return [...rows.up, ...rows.down].filter((card): card is number => card !== null)
}

// --- Tricks

const rulesOf = (s: Pick<State, "ids">) => ({ suitOf: (card: number) => suitOfId(s, card), rankOf: (card: number) => valueOf(keyOf(s, card)), trump: TRUMP })

/**
 * The play that wins `trick` (pp. 3–4): the highest rocket, else the highest card of the suit led. The kit's `trickWinner` names players by strings, so each play goes in under its place in the trick and
 * comes back by it.
 */
export function winnerOf(s: Pick<State, "ids">, trick: readonly Play[]): Play {
  const won = trickWinner(
    trick.map((play, at) => ({ playerId: String(at), card: play.card })),
    rulesOf(s),
  )
  return trick[Number(won.playerId)]!
}

/** The suit led in the trick going on, `null` before the lead (p. 4). */
export const ledOf = (s: Pick<State, "ids" | "trick">): Suit | null => (s.trick[0] ? suitOfId(s, s.trick[0].card) : null)

/** Who leads the trick going on or the next one: its first card's member, else the winner of the last trick (p. 10), else the commander (p. 10). */
export function leaderOf(s: Pick<State, "ids" | "trick" | "tricks" | "commander">): number {
  const first = s.trick[0]
  if (first) return first.member
  const last = s.tricks.at(-1)
  return last ? winnerOf(s, last).member : s.commander
}

/** Who plays the next card of the trick going on, clockwise from the leader (p. 4); `undefined` once every member has. */
export function nextToPlayOf(s: State): number | undefined {
  if (s.trick.length >= s.order.length) return undefined
  const at = s.order.indexOf(leaderOf(s))
  return s.order[(at + s.trick.length) % s.order.length]
}

/**
 * The cards a member may play to the trick going on (pp. 3–4): the cards of the suit led when they hold any, else any card. JARVIS plays its face-up cards only, and follows suit with them only (open
 * point "its rows").
 */
export function playableOf(s: State, member: number): number[] {
  const cards = isJarvis(s, member) ? jarvisUp(s) : s.hands[member]!
  return playableCards(cards, ledOf(s), { suitOf: (card: number) => suitOfId(s, card) })
}

/** By member, the tricks won in this attempt. */
export function trickCountsOf(s: State): number[] {
  const counts = membersOf(s).map(() => 0)
  for (const trick of s.tricks) {
    const { member } = winnerOf(s, trick)
    counts[member] = counts[member]! + 1
  }
  return counts
}

/** By task, the trick (from 1) whose cards held its playing card, `null` while it is not played to a trick won. */
export function wonAtOf(s: State): (number | null)[] {
  return s.tasks.map((task) => {
    const at = s.tricks.findIndex((trick) => trick.some((play) => keyOf(s, play.card) === task.card))
    return at < 0 ? null : at + 1
  })
}
