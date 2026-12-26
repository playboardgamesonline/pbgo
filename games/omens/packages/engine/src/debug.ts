import { playOn, playUntil } from "@pbgo/engine-kit"
import { CATALOGUE, type CardKey } from "./catalogue"
import { autoPlayFor } from "./flow"
import { type Ctx, close, isOver, open, sortHand, waitingFor } from "./machine"
import type { State } from "./types"

/** The debug panel, for development, and the situations of the sandbox (`/omens/preview/play?scenario=<name>`). A command plays by the rules or swaps cards between places: it never makes one up. */

const HOOKS = { isOver, waitingFor, autoPlayFor }
const STEPS = 5_000

const playOne = (state: State): State => {
  const [first] = waitingFor(state)
  return first === undefined ? state : autoPlayFor(state, first)
}

/** Puts `key` in the hand of `seat`, in exchange for a card of that hand that is not in `keep`; nothing when it is on the table or discarded. */
function give(ctx: Ctx, seat: number, key: CardKey, keep: readonly CardKey[]): void {
  const { s } = ctx
  const id = s.ids[CATALOGUE.indexOf(key)]!
  const hand = s.hands[seat]!
  if (hand.includes(id)) return
  const kept = keep.map((other) => s.ids[CATALOGUE.indexOf(other)]!)
  const slot = hand.findIndex((card) => !kept.includes(card))
  if (slot < 0) return
  for (const pile of [s.rest, ...s.hands]) {
    const at = pile.indexOf(id)
    if (at < 0) continue
    ;[pile[at], hand[slot]] = [hand[slot]!, id]
    break
  }
  s.hands = s.hands.map((held) => sortHand(s, held))
}

/** The player who plays now is given these cards. */
const holding =
  (...keys: CardKey[]) =>
  (state: State): State => {
    if (state.stage.kind !== "play") return state
    const ctx = open(state)
    const { seat } = state.stage
    keys.forEach((key, i) => give(ctx, seat, key, keys.slice(0, i)))
    return close(ctx).state
  }

/** Two cards are played by absent players, then the next one is given these cards: something is in play to take. */
const afterTwo = (...keys: CardKey[]) => (state: State): State => holding(...keys)(playUntil(HOOKS, state, (s) => s.stage.kind === "play" && s.table.length >= 2, 50))

export const debugCommands: Record<string, (state: State) => State> = {
  turn: playOne,
  bout: (state) => {
    const { round, bout } = state
    return playUntil(HOOKS, playOne(state), (s) => s.round !== round || s.bout !== bout || s.stage.kind === "scored", STEPS)
  },
  round: (state) => playUntil(HOOKS, playOne(state), (s) => s.stage.kind === "scored", STEPS),
  over: (state) => playOn(HOOKS, state, STEPS),
  dream: holding("dream", "law"),
  law: holding("law", "luck"),
  secret: holding("secret", "absolute-30"),
  absolute: holding("absolute-30", "secret"),
  jealousy: afterTwo("jealousy", "wrath"),
  wrath: afterTwo("wrath", "betrayal"),
  betrayal: afterTwo("betrayal", "jealousy"),
}
