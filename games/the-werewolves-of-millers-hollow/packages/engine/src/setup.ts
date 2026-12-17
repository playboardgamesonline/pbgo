import { type SetupArgs, assertPlayers, createSaveableRng, issueIds, normalizeOptions, randomSeed, shuffle, sideSeed } from "@pbgo/engine-kit"
import { close, open, startNight } from "./machine"
import { OPTIONS } from "./options"
import { ROLE_KEYS, deckFor } from "./roles"
import type { State, WerewolfStep } from "./types"

/** The platform seats 12 at the most for now: the rulebook's 13 to 18 are left out (rules spec, "Not in this spec"). */
export const MIN_PLAYERS = 8
export const MAX_PLAYERS = 12

/**
 * A new game: the deck of the table shuffled, one card dealt to each player and, with the Thief, two left in the middle (pp. 9–11); the first night begins. The ids of the cards come from a side stream of the
 * seed, so they say nothing of the shuffle.
 */
export function setupStep({ players, options, seed = randomSeed() }: SetupArgs): WerewolfStep {
  assertPlayers(players, { min: MIN_PLAYERS, max: MAX_PLAYERS })
  const resolved = normalizeOptions(OPTIONS, options, { playerCount: players.length })
  const rng = createSaveableRng(seed)
  const deck = shuffle(deckFor(players.length, resolved), rng)
  const cards = deck.map((role) => ROLE_KEYS.indexOf(role))
  const held = players.map((_, seat) => seat)
  const middle = cards.slice(players.length).map((_, i) => players.length + i)
  const thief = held.findIndex((card) => deck[card] === "thief")
  const state: State = {
    options: resolved,
    seats: players.map((player) => player.id),
    rng: rng.save(),
    cards,
    ids: issueIds(cards.length, createSaveableRng(sideSeed(seed, 1))),
    held,
    middle,
    thief: thief < 0 ? null : thief,
    alive: players.map(() => true),
    lovers: [],
    sheriff: null,
    heal: true,
    poison: true,
    night: 0,
    day: 0,
    phase: "seer",
    timer: null,
    picks: {},
    spied: false,
    victim: null,
    healed: false,
    poisoned: null,
    votes: {},
    ready: {},
    shooters: [],
    successor: null,
    after: "night",
    winner: null,
  }
  const ctx = open(state)
  startNight(ctx, undefined)
  return close(ctx)
}

export const setupGame = (args: SetupArgs): State => setupStep(args).state
