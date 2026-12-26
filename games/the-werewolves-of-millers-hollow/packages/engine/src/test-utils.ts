import type { OptionValues, PlayerInfo } from "@pbgo/engine-kit"
import { step } from "./actions"
import { GAME } from "./game"
import { CHARACTERS, ROLE_KEYS, type RoleKey } from "./roles"
import { setupGame } from "./setup"
import type { Action, State, WerewolfStep } from "./types"

/** Helpers shared by the tests: they build states and play actions; the rules are not written again here. */

export const T0 = 1_000_000

export function seedOf(i: number): number {
  return (i + 1) * 2 ** 32 + (Math.imul(i + 1, 0x9e3779b1) >>> 0)
}

export const PLAYER_IDS = ["ann", "bob", "cid", "dee", "eve", "fay", "gus", "hal", "ivy", "jon", "kim", "lea"] as const

export function players(n: number): PlayerInfo[] {
  return PLAYER_IDS.slice(0, n).map((id) => ({ id, nickname: id.toUpperCase() }))
}

/** A game set up and gone live at `T0`. */
export function newGame(n: number, options: OptionValues = {}, seed = seedOf(0)): State {
  return GAME.begin!(setupGame({ players: players(n), options, seed }), T0)
}

/**
 * A game whose cards are `roles`, one per seat in order, then the middle (two more with the Thief), gone live at `T0`. The options follow the characters given: a special character is on when it is in `roles`.
 */
export function rigged(roles: readonly RoleKey[], options: OptionValues = {}): State {
  const count = roles.includes("thief") ? roles.length - 2 : roles.length
  const switches = Object.fromEntries(CHARACTERS.map((character) => [character.key, roles.includes(character.role)]))
  const base = setupGame({ players: players(count), options: { ...switches, sheriff: false, ...options }, seed: seedOf(count) })
  const asideRoles = base.aside.map((card) => ROLE_KEYS[base.cards[card]!]!)
  const all = [...roles, ...asideRoles]
  const cards = all.map((role) => ROLE_KEYS.indexOf(role))
  const thief = roles.slice(0, count).indexOf("thief")
  return GAME.begin!(
    {
      ...base,
      cards,
      ids: all.map((_, i) => base.ids[i] ?? 9_000 + i),
      held: roles.slice(0, count).map((_, i) => i),
      middle: roles.slice(count).map((_, i) => count + i),
      aside: asideRoles.map((_, i) => roles.length + i),
      thief: thief < 0 ? null : thief,
    },
    T0,
  )
}

/** The time of a move in the step the game is on: a second after it began. */
export const now = (s: State): number => (s.timer ? s.timer.endsAt - s.timer.seconds * 1000 + 1000 : T0)

/** An action without its time, which the helpers fill in. */
export type Move = Action extends infer A ? (A extends Action ? Omit<A, "at"> & { at?: number } : never) : never

export const said = (s: State, action: Move): WerewolfStep => step(s, { ...action, at: action.at ?? now(s) } as Action)
export const act = (s: State, action: Move): State => said(s, action).state

/** The clock runs out on the step. */
export const timeout = (s: State): State => step(s, { type: "timeout", playerId: "system", at: s.timer!.endsAt }).state
export const timedOut = (s: State): WerewolfStep => step(s, { type: "timeout", playerId: "system", at: s.timer!.endsAt })

/** Runs the clock out until the game is at `phase`. */
export function until(s: State, phase: State["phase"], max = 50): State {
  let state = s
  for (let i = 0; state.phase !== phase; i++) {
    if (i >= max || state.phase === "over") throw new Error(`never reached ${phase}, stopped at ${state.phase}`)
    state = timeout(state)
  }
  return state
}

export const id = (s: State, seat: number): string => s.seats[seat]!
