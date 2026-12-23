import { type PlayerInfo, type Rng, cardOf, keyOfId, seatOf } from "@pbgo/engine-kit"
import { step } from "./actions"
import { POLICY_CARDS, type Party, ROLE_CARDS, type RoleKey, rolesAt } from "./catalogue"
import { GAME } from "./game"
import { eligibleChancellors, powerTargets, vetoUnlocked } from "./machine"
import { setupGame } from "./setup"
import type { Action, SecretHitlerStep, State } from "./types"

/**
 * Helpers shared by the tests. They build states and actions and check invariants; the rules are not written again here but where a test says so (`secretsFor`, `problems`, the small model of the
 * booklet in `simulation.test.ts`). Policies are named by their party and roles by their name, and found by them in the state, because a test never knows which id a card holds.
 */

// --- Setting up

/** The seed of the `i`th game of a test: it moves both halves, the shuffles' (low bits) and the ids' (`sideSeed`, high bits). */
export function seedOf(i: number): number {
  return (i + 1) * 2 ** 32 + (Math.imul(i + 1, 0x9e3779b1) >>> 0)
}

export const PLAYER_IDS = ["ana", "bob", "cleo", "dan", "eva", "fay", "gus", "hal", "ivy", "joe"] as const

export function players(n: number): PlayerInfo[] {
  return PLAYER_IDS.slice(0, n).map((id) => ({ id, nickname: id.toUpperCase() }))
}

export function newState(n: number, seed: number = seedOf(0)): State {
  return setupGame({ players: players(n), seed })
}

export function seatIn(state: State, playerId: string): number {
  const seat = seatOf(state.seats, playerId)
  if (seat < 0) throw new Error(`${playerId} is not at the table`)
  return seat
}

export const idAt = (state: State, seat: number): string => state.seats[seat]!

// --- Reading a state by names

export const partyOfId = (state: State, id: number): Party => keyOfId(state.policyIds, POLICY_CARDS, id)
export const roleOfId = (state: State, id: number): RoleKey => keyOfId(state.roleIds, ROLE_CARDS, id)
export const rolesOf = (state: State): RoleKey[] => state.roles.map((id) => roleOfId(state, id))
export const parties = (state: State, ids: readonly number[]): Party[] => ids.map((id) => partyOfId(state, id))
export const seatOfRole = (state: State, role: RoleKey): number => rolesOf(state).indexOf(role)

export function waiting(state: State): string[] {
  return [...GAME.waitingFor!(state)]
}

/** The code an action is refused with; a throw without a code is rethrown (a bug of the game). */
export function refusal(run: () => unknown): string {
  try {
    run()
  } catch (error) {
    const code = (error as { code?: unknown }).code
    if (typeof code === "string") return code
    throw error
  }
  throw new Error("The action was accepted")
}

export const play = (state: State, action: Action): State => step(state, action).state
export const stepped = (state: State, action: Action): SecretHitlerStep => step(state, action)

// --- Rigging a table: only permutations of what the table holds, so the ids stay the ones of a real game

/** The roles by seat, as named: the role cards of the table are given out again in that order (`roles` must be the roles the table dealt, in any order). */
export function withRoles(state: State, roles: readonly RoleKey[]): State {
  const left = [...state.roles]
  const dealt = roles.map((role) => {
    const at = left.findIndex((id) => roleOfId(state, id) === role)
    if (at < 0) throw new Error(`The table has no ${role} left to give`)
    return left.splice(at, 1)[0]!
  })
  if (left.length > 0) throw new Error("Every seat needs a role")
  return { ...state, roles: dealt }
}

/** The deck with Policies of `top` on top, in that order, taken from the deck and then the discard; the rest of the deck follows as it was. */
export function withDeck(state: State, top: readonly Party[]): State {
  const deck = [...state.deck]
  const discard = [...state.discard]
  const head: number[] = []
  for (const party of top) {
    let at = deck.findIndex((id) => partyOfId(state, id) === party)
    if (at >= 0) head.push(deck.splice(at, 1)[0]!)
    else {
      at = discard.findIndex((id) => partyOfId(state, id) === party)
      if (at < 0) throw new Error(`No ${party} Policy is left to put on the deck`)
      head.push(discard.splice(at, 1)[0]!)
      // keep the size of the deck: one tile of the deck goes to the discard in its place
      const back = deck.pop()
      if (back !== undefined) discard.push(back)
    }
  }
  return { ...state, deck: [...head, ...deck], discard }
}

/** Policies moved from the deck to the tracks, as if enacted earlier (`liberal`, `fascist` of each), the deck keeping its order otherwise. */
export function withTracks(state: State, liberal: number, fascist: number): State {
  const deck = [...state.deck]
  const take = (party: Party, count: number) =>
    Array.from({ length: count }, () => {
      const at = deck.findIndex((id) => partyOfId(state, id) === party)
      if (at < 0) throw new Error(`No ${party} Policy left in the deck`)
      return deck.splice(at, 1)[0]!
    })
  return { ...state, liberal: [...state.liberal, ...take("liberal", liberal)], fascist: [...state.fascist, ...take("fascist", fascist)], deck }
}

/** The President of the round set to `seat` (as if the placard had come there). */
export function withPresident(state: State, seat: number): State {
  return { ...state, president: seat, rotation: seat }
}

// --- Playing a round

export function nominate(state: State, chancellor: string): State {
  return play(state, { type: "nominate", playerId: idAt(state, state.president), chancellor })
}

/** Every player the vote waits for votes: `ja` for all, or a vote per player id (the others Ja!). */
export function voteAll(state: State, ja: boolean | Record<string, boolean> = true): State {
  let s = state
  for (const playerId of waiting(s)) s = play(s, { type: "vote", playerId, ja: typeof ja === "boolean" ? ja : (ja[playerId] ?? true) })
  return s
}

/** A government is elected: the President names `chancellor` and everybody votes Ja!. */
export function elect(state: State, chancellor: string): State {
  return voteAll(nominate(state, chancellor), true)
}

/** The President discards the first Policy of `party` they hold. */
export function presidentDiscards(state: State, party: Party): State {
  const policy = state.hand.find((id) => partyOfId(state, id) === party)
  if (policy === undefined) throw new Error(`The President holds no ${party} Policy`)
  return play(state, { type: "discard", playerId: idAt(state, state.president), policy })
}

/** The Chancellor enacts the first Policy of `party` they hold. */
export function chancellorEnacts(state: State, party: Party): State {
  const policy = state.hand.find((id) => partyOfId(state, id) === party)
  if (policy === undefined) throw new Error(`The Chancellor holds no ${party} Policy`)
  return play(state, { type: "enact", playerId: idAt(state, state.chancellor!), policy })
}

/** A whole session that enacts a Policy of `party`, from a nomination: the deck is stacked so that the session draws three of it. */
export function enactRound(state: State, chancellor: string, party: Party): State {
  const s = elect(withDeck(state, [party, party, party]), chancellor)
  return chancellorEnacts(presidentDiscards(s, party), party)
}

// --- What a viewer must not see, written again from the rules spec (Who sees what)

/** The seats whose roles the night shows to `seat` (p. 3), written again: a Fascist sees the Fascist team; Hitler sees it at 5-6 players; a Liberal sees no one. */
export function nightOf(state: State, seat: number): number[] {
  const roles = rolesOf(state)
  const role = roles[seat]!
  if (role === "liberal" || (role === "hitler" && state.seats.length > 6)) return []
  return roles.flatMap((other, i) => (i !== seat && other !== "liberal" ? [i] : []))
}

/**
 * What `viewer` must never be shown: the role cards not dealt, the roles they were not shown (until the end), the order of the deck (but the Policy Peek, to the President using it), and the Policies
 * in the government's hands to everybody outside it. A spectator, who never holds a Policy, never sees a discarded one either.
 */
export function secretsFor(state: State, viewer: string | null): number[] {
  const seat = viewer === null ? -1 : state.seats.indexOf(viewer)
  const over = state.phase === "over"
  const undealt = state.roleIds.filter((id) => !state.roles.includes(id))
  const roles = over ? [] : state.roles.filter((_, i) => i !== seat && !(seat >= 0 && nightOf(state, seat).includes(i)))
  const peeking = state.phase === "peek" && seat === state.president
  const deck = peeking ? state.deck.slice(3) : state.deck
  const holds =
    (state.phase === "president" && seat === state.president) || ((state.phase === "chancellor" || state.phase === "veto") && (seat === state.president || seat === state.chancellor))
  const hand = holds ? [] : state.hand
  const discard = viewer === null || seat < 0 ? state.discard : []
  return [...undealt, ...roles, ...deck, ...hand, ...discard]
}

// --- Invariants of a state, as sentences

export function problems(state: State): string[] {
  const found: string[] = []
  const n = state.seats.length
  const over = state.phase === "over"
  const policies = [...state.deck, ...state.discard, ...state.liberal, ...state.fascist, ...state.hand]
  if (policies.length !== 17 || new Set(policies).size !== 17) found.push(`the 17 Policies are not each in one place (${policies.length})`)
  if (policies.some((id) => cardOf(state.policyIds, id) < 0)) found.push("a Policy holds an id the table does not issue")
  if (new Set([...state.policyIds, ...state.roleIds]).size !== state.policyIds.length + state.roleIds.length) found.push("two cards hold the same id")
  if (state.liberal.some((id) => partyOfId(state, id) !== "liberal") || state.fascist.some((id) => partyOfId(state, id) !== "fascist")) found.push("a Policy is on the wrong track")
  if (state.liberal.length > 5 || state.fascist.length > 6) found.push("a track is over full")
  if (!over && (state.liberal.length >= 5 || state.fascist.length >= 6)) found.push("a full track and the game goes on")
  if (state.tracker < 0 || state.tracker > 2) found.push(`the Election Tracker at ${state.tracker}`)
  const roles = rolesOf(state)
  const wanted = rolesAt(n)
  for (const role of ["liberal", "fascist", "hitler"] as const) if (roles.filter((one) => one === role).length !== wanted[role]) found.push(`${role}: not the table's count`)
  if (state.executed.length > 2 || new Set(state.executed).size !== state.executed.length) found.push("executions: more than the track's two, or one player twice")
  if (!over && state.executed.includes(state.president)) found.push("an executed President")
  if (!over && state.chancellor !== null && state.executed.includes(state.chancellor)) found.push("an executed Chancellor")
  const size = { president: 3, chancellor: 2, veto: 2 }[state.phase as string] ?? 0
  if (!over && state.hand.length !== size) found.push(`${state.hand.length} Policies in hand in phase ${state.phase}`)
  if (["nominate", "vote", "investigate", "specialElection", "peek", "execution"].includes(state.phase) && state.deck.length < 3) found.push(`the deck holds ${state.deck.length} at ${state.phase}`)
  const living = state.seats.filter((_, seat) => !state.executed.includes(seat))
  if (state.phase === "vote" && JSON.stringify(Object.keys(state.votes).sort()) !== JSON.stringify([...living].sort())) found.push("the votes are not the living players'")
  if (state.phase !== "vote" && Object.keys(state.votes).length > 0) found.push("votes kept outside a vote")
  if (over !== (state.ending !== null)) found.push("over without an ending, or an ending and not over")
  if (state.phase === "nominate" && eligibleChancellors(state).length === 0) found.push("nobody to nominate")
  return found
}

// --- Random play

const pick = <T>(rng: Rng, items: readonly T[]): T => {
  if (items.length === 0) throw new Error("Nothing to pick from")
  return items[Math.floor(rng() * items.length)]!
}

/** A legal action for `playerId`, one of the players the game waits for, at random: governments are voted in a bit more often than not, so that games reach the powers and the veto. */
export function randomAction(state: State, rng: Rng, playerId: string): Action {
  const s = state
  const ids = (seats: readonly number[]) => seats.map((seat) => idAt(s, seat))
  switch (s.phase) {
    case "nominate":
      return { type: "nominate", playerId, chancellor: pick(rng, ids(eligibleChancellors(s))) }
    case "vote":
      return { type: "vote", playerId, ja: rng() < 0.65 }
    case "president":
      return { type: "discard", playerId, policy: pick(rng, s.hand) }
    case "chancellor":
      if (vetoUnlocked(s) && !s.vetoRefused && rng() < 0.3) return { type: "veto", playerId }
      return { type: "enact", playerId, policy: pick(rng, s.hand) }
    case "veto":
      return { type: "answerVeto", playerId, agree: rng() < 0.5 }
    case "investigate":
    case "specialElection":
      return { type: s.phase, playerId, target: pick(rng, ids(powerTargets(s, s.phase))) }
    case "execution":
      return { type: "execute", playerId, target: pick(rng, ids(powerTargets(s, "execution"))) }
    case "peek":
      return { type: "endPeek", playerId }
    case "over":
      throw new Error("Nobody plays once the game is over")
  }
}
