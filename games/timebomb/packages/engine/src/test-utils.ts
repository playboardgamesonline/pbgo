import { type PlayerInfo, type Rng, cardOf, createRng, keyOfId, seatOf } from "@pbgo/engine-kit"
import { step } from "./actions"
import { ROLE_CARDS, ROUNDS, TEAM_KEYS, type TeamKey, WIRE_CARDS, WIRE_KEYS, type WireCounts, type WireKey, WIRES_PER_PLAYER, roleCardsOf, rolesAt, setAsideAt, wiresAt, wiresInPlay } from "./catalogue"
import { GAME } from "./game"
import { setupGame } from "./setup"
import type { Action, Cut, State, TimeBombLogEntry, TimeBombStep } from "./types"
import { playerView } from "./view"

/**
 * Helpers shared by the tests. They build states and actions and check invariants; the rules are never written again here (the one exception is the small model of the booklet in `simulation.test.ts`,
 * written a second time on purpose, to be compared with the engine's). Wires are named by their kind and roles by their team, and found by them in the state, because a test never knows which id a card
 * holds. Nothing here reads the disk or the clock: the check of a pure engine reads this file as part of the engine.
 */

// --- Setting up

/**
 * The seed of the `i`th game of a test. The deal uses the LOW 32 bits of a seed and the ids of the cards the HIGH bits (`sideSeed`), so two games only differ in both when their seeds differ in both: this
 * one moves the two halves.
 */
export function seedOf(i: number): number {
  return (i + 1) * 2 ** 32 + (Math.imul(i + 1, 0x9e3779b1) >>> 0)
}

export const PLAYER_IDS = ["ana", "bob", "cleo", "dan", "eva", "fay", "gus", "hal"] as const

/** The first `n` players of the tests, in seat order. */
export function players(n: number): PlayerInfo[] {
  return PLAYER_IDS.slice(0, n).map((id) => ({ id, nickname: id.toUpperCase() }))
}

/** A real game, set up and dealt: the first player holds the wire cutters. */
export function newState(n: number, seed: number = seedOf(0)): State {
  return setupGame({ players: players(n), seed })
}

// --- Reading a state by kinds and teams

/** The seat of a player of the table (`seatOf` of the kit, which a test that names somebody who is not at the table must not get a `-1` from). */
export function seatIn(state: State, playerId: string): number {
  const seat = seatOf(state.seats, playerId)
  if (seat < 0) throw new Error(`${playerId} is not at the table`)
  return seat
}

/** The kind of a wire, by its id. */
export const kindOf = (state: State, id: number): WireKey => keyOfId(state.wireIds, WIRE_CARDS, id)

/** The team of a role card, by its id. */
export const teamOfId = (state: State, id: number): TeamKey => ROLE_CARDS[cardOf(state.roleIds, id)]!.team

/** The places of a player's row, by kind: `null` where the wire was cut. */
export function rowKinds(state: State, playerId: string): (WireKey | null)[] {
  return state.wires[seatIn(state, playerId)]!.map((id) => (id === null ? null : kindOf(state, id)))
}

/** The team of each player, in seat order. */
export function teams(state: State): TeamKey[] {
  return state.roles.map((id) => teamOfId(state, id))
}

/** The kinds of the wires cut so far, oldest first. */
export function cutKinds(state: State): WireKey[] {
  return state.cuts.map((cut) => kindOf(state, cut.wire))
}

/** How many wire cards of each kind a list of ids holds, counted here from the kinds. */
export function counted(state: State, ids: readonly number[]): WireCounts {
  const counts: WireCounts = { safe: 0, defusing: 0, bomb: 0 }
  for (const id of ids) counts[kindOf(state, id)] += 1
  return counts
}

/** The holder of the wire cutters, written again from the rule of p. 11: the player whose wire was cut last, the first player before any cut. */
export function holder(state: State): string {
  const last = state.cuts.at(-1)
  return state.seats[last === undefined ? state.first : last.seat]!
}

/** Who the game waits for. */
export function waiting(state: State): string[] {
  return [...GAME.waitingFor!(state)]
}

export function viewOf(state: State, viewer: string | null) {
  return playerView(state, viewer)
}

/** The first place of a player's row that holds a wire of `kind`. */
export function placeOf(state: State, playerId: string, kind: WireKey): number {
  const place = rowKinds(state, playerId).indexOf(kind)
  if (place < 0) throw new Error(`${playerId} has no face-down ${kind} wire`)
  return place
}

// --- Rigging a table

export type Layout = {
  /** A number of players, or their ids. 5 when missing. */
  players?: number | readonly string[]
  /** The player who took the wire cutters at setup. The first player when missing. */
  first?: string
  /** The team of some players; the others take the role cards the table has left, Sherlock first. */
  roles?: Record<string, TeamKey>
  /** At 4 and 7 players, the team of the role card set aside; the card the table has left when missing. */
  aside?: TeamKey
  /** The wires cut so far, oldest first: whose wire, and its kind. A round is one cut for each player. */
  cuts?: readonly { from: string; kind: WireKey }[]
  /** The places of some rows, by kind, `null` for a place whose wire was cut in this round. The other rows take the wires the table has left, their cut places first. */
  rows?: Record<string, readonly (WireKey | null)[]>
  seed?: number
}

/**
 * A table the test rigged: the roles, the cuts and the rows it names are where it says (the ids are the ones of a real game of that seed), the rest of the table is filled with what the table has left: the
 * other role cards, and the other wire cards in play, in the order of the box (safe wires first). Nothing is dealt: the state is exactly the one described.
 */
export function layout(spec: Layout = {}): State {
  const seated = typeof spec.players === "number" ? PLAYER_IDS.slice(0, spec.players) : (spec.players ?? PLAYER_IDS.slice(0, 5))
  const n = seated.length
  const base = setupGame({ players: seated.map((id) => ({ id, nickname: id.toUpperCase() })), seed: spec.seed ?? seedOf(0) })
  const seat = (player: string): number => {
    const found = seatOf(seated, player)
    if (found < 0) throw new Error(`${player} is not at the table`)
    return found
  }

  // the roles: the teams the table prepares (p. 8), the named ones first, each team's cards in the order of their faces
  const free: Record<TeamKey, number[]> = { sherlock: roleCardsOf("sherlock").slice(0, rolesAt(n).sherlock), moriarty: roleCardsOf("moriarty").slice(0, rolesAt(n).moriarty) }
  const takeRole = (team: TeamKey): number => {
    const card = free[team].shift()
    if (card === undefined) throw new Error(`A table of ${n} has no more role cards of the ${team} team`)
    return base.roleIds[card]!
  }
  const anyRole = (): number => takeRole(free.sherlock.length > 0 ? "sherlock" : "moriarty")
  const named = seated.map((id) => (spec.roles?.[id] === undefined ? undefined : takeRole(spec.roles[id]!)))
  const aside = setAsideAt(n) > 0 ? (spec.aside === undefined ? undefined : takeRole(spec.aside)) : null
  const roles = named.map((role) => role ?? anyRole())
  const asideId = aside === undefined ? anyRole() : aside

  // the wires: the cards the table uses (p. 9), the named ones first
  const left = new Map<WireKey, number[]>(WIRE_KEYS.map((kind) => [kind, wiresInPlay(n).filter((card) => WIRE_CARDS[card] === kind).map((card) => base.wireIds[card]!)]))
  const takeWire = (kind: WireKey): number => {
    const id = left.get(kind)!.shift()
    if (id === undefined) throw new Error(`A table of ${n} has no more ${kind} wires`)
    return id
  }
  const cuts: Cut[] = (spec.cuts ?? []).map(({ from, kind }) => ({ seat: seat(from), wire: takeWire(kind) }))
  const round = 1 + Math.floor(cuts.length / n)
  const size = WIRES_PER_PLAYER - (round - 1)
  const thisRound = cuts.slice((round - 1) * n)
  const cutFrom = (i: number) => thisRound.filter((cut) => cut.seat === i).length
  const rows: (number | null)[][] = seated.map((id, i) => {
    const kinds = spec.rows?.[id]
    if (kinds === undefined) return []
    if (kinds.length !== size) throw new Error(`${id}'s row has ${kinds.length} places: round ${round} deals ${size}`)
    if (kinds.filter((kind) => kind === null).length !== cutFrom(i)) throw new Error(`${id}'s row does not have a cut place for each of their wires cut this round`)
    return kinds.map((kind) => (kind === null ? null : takeWire(kind)))
  })
  const rest = WIRE_KEYS.flatMap((kind) => left.get(kind)!)
  seated.forEach((id, i) => {
    if (spec.rows?.[id] !== undefined) return
    const cutPlaces = cutFrom(i)
    rows[i] = [...Array.from({ length: cutPlaces }, () => null), ...rest.splice(0, size - cutPlaces)]
  })
  if (rest.length > 0) throw new Error(`${rest.length} wires of the table are nowhere: the rows and the cuts do not add up`)
  return { ...base, first: seat(spec.first ?? seated[0]!), roles, aside: asideId, wires: rows, cuts }
}

// --- Playing

/** The holder cuts the wire in place `position` of `target`'s row. */
export function cutStep(state: State, target: string, position: number): TimeBombStep {
  return step(state, { type: "cut", playerId: holder(state), target, position })
}

/** The same, giving the state. */
export function cutAt(state: State, target: string, position: number): State {
  return cutStep(state, target, position).state
}

/** The holder cuts the first face-down wire of `kind` of `target`. */
export function cutKind(state: State, target: string, kind: WireKey): State {
  return cutAt(state, target, placeOf(state, target, kind))
}

/** The kinds of the events of a step, in order. */
export function kinds(result: { events: readonly TimeBombLogEntry[] }): string[] {
  return result.events.map(({ event }) => event.kind)
}

/** What a test expects an action to be refused with. */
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

// --- Invariants

/**
 * What must hold for any state of the game. Gives what does not, one sentence each: `[]` is a sound state. The tests call it after every move. Written from the booklet (pp. 8-12) with the kinds and the
 * teams, never with the engine's readers.
 */
export function problems(state: State): string[] {
  const found: string[] = []
  const n = state.seats.length
  if (n < 4 || n > 8 || new Set(state.seats).size !== n) found.push(`${n} seats are not a table of 4 to 8 different players`)

  // the ids: 8 role cards and 40 wire cards, all different
  const ids = [...state.roleIds, ...state.wireIds]
  if (state.roleIds.length !== ROLE_CARDS.length || state.wireIds.length !== WIRE_CARDS.length || new Set(ids).size !== ids.length) found.push("the ids are not 48 different numbers")

  // the roles: one for each player, the one set aside at 4 and 7, the counts of p. 8
  const dealtRoles = [...state.roles, ...(state.aside === null ? [] : [state.aside])]
  if (state.roles.length !== n) found.push(`${state.roles.length} roles for ${n} seats`)
  if (new Set(dealtRoles).size !== dealtRoles.length || dealtRoles.some((id) => !state.roleIds.includes(id))) found.push("a role card is in two places, or is not one of the box")
  if ((state.aside !== null) !== (setAsideAt(n) > 0)) found.push(`a role card is set aside at ${n} players: ${String(state.aside)}`)
  else for (const team of TEAM_KEYS) if (dealtRoles.filter((id) => teamOfId(state, id) === team).length !== rolesAt(n)[team]) found.push(`the ${team} team does not have the role cards of p. 8`)

  // the wires: every wire of the table in one place, a row or a cut, the counts of p. 9
  const faceDown = state.wires.flat().filter((id): id is number => id !== null)
  const placed = [...faceDown, ...state.cuts.map((cut) => cut.wire)]
  if (new Set(placed).size !== placed.length) found.push("a wire is in two places")
  if (placed.some((id) => !state.wireIds.includes(id))) found.push("a wire that is not one of the box is in play")
  const inPlay = counted(state, placed)
  for (const kind of WIRE_KEYS) if (inPlay[kind] !== wiresAt(n)[kind]) found.push(`${inPlay[kind]} ${kind} wires are in play at ${n} players, not ${wiresAt(n)[kind]}`)

  // the rounds: n cuts each, four at most; the rows of a round all have one place fewer than the round before
  if (state.wires.length !== n) found.push(`${state.wires.length} rows for ${n} seats`)
  const c = state.cuts.length
  if (c > ROUNDS * n) found.push(`${c} cuts: more than four rounds`)
  const ended = c === ROUNDS * n || (c > 0 && endsTheGame(state, c - 1))
  const round = ended ? Math.ceil(c / n) : 1 + Math.floor(c / n)
  const size = WIRES_PER_PLAYER - (round - 1)
  state.wires.forEach((row, seat) => {
    if (row.length !== size) found.push(`seat ${seat} has ${row.length} places in round ${round}, not ${size}`)
    const cutHere = state.cuts.slice((round - 1) * n).filter((cut) => cut.seat === seat).length
    if (row.filter((id) => id === null).length !== cutHere) found.push(`seat ${seat} has an empty place for each of its wires cut this round no more`)
  })

  // the cuts: never a wire of the player who holds the wire cutters (p. 10), and nothing after the cut that ends the game (p. 12)
  if (state.first < 0 || state.first >= n) found.push("the first player is not a seat")
  state.cuts.forEach((cut, i) => {
    const cutter = i === 0 ? state.first : state.cuts[i - 1]!.seat
    if (cut.seat < 0 || cut.seat >= n) found.push(`cut ${i} is from no seat`)
    if (cut.seat === cutter) found.push(`cut ${i}: a player cut one of their own wires`)
    if (i < c - 1 && endsTheGame(state, i)) found.push(`cut ${i} ended the game, and the game went on`)
  })
  return found
}

/** Whether the cut `i` of a state ends the game, written again from p. 12: the bomb (p. 11), or the last defusing wire in play (p. 10). */
export function endsTheGame(state: State, i: number): boolean {
  const kind = kindOf(state, state.cuts[i]!.wire)
  if (kind === "bomb") return true
  return kind === "defusing" && state.cuts.slice(0, i + 1).filter((cut) => kindOf(state, cut.wire) === "defusing").length === wiresAt(state.seats.length).defusing
}

// --- Random play

/** A legal move for the player the game waits for: the choices are the ones a table makes, at random. */
export function randomAction(state: State, rng: Rng): Action {
  const [playerId] = waiting(state)
  if (playerId === undefined) throw new Error("The game waits for nobody")
  const me = seatIn(state, playerId)
  const targets = state.seats.filter((id, seat) => seat !== me && state.wires[seat]!.some((wire) => wire !== null))
  const target = targets[Math.floor(rng() * targets.length)]!
  const places = state.wires[seatIn(state, target)]!.flatMap((wire, place) => (wire === null ? [] : [place]))
  return { type: "cut", playerId, target, position: places[Math.floor(rng() * places.length)]! }
}

/** Plays at random, for the player the game waits for, until `stop` says so. Gives every state met, the first one included. */
export function playRandomly(state: State, seed: number, stop: (state: State) => boolean = () => false, maxMoves = 1_000): State[] {
  const rng = createRng(seed)
  const seen = [state]
  let current = state
  for (let i = 0; i < maxMoves && waiting(current).length > 0 && !stop(current); i++) {
    current = step(current, randomAction(current, rng)).state
    seen.push(current)
  }
  return seen
}
